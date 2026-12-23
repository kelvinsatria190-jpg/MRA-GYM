import { useCallback, useEffect, useRef, useState } from 'react';
import {
  registerUser,
  loginUser,
  logoutUser,
  getCurrentUser,
} from './auth';
import { loadCloudData, saveCloudData } from './cloudData';

const GUEST_EMAIL = 'guest@mragym.local';

export function useSupabaseMraAuth({
  state,
  setState,
  createInitialState,
  mergeWithDefaults,
  showToast,
}) {
  const [authReady, setAuthReady] = useState(false);
  const [cloudUserId, setCloudUserId] = useState(null);
  const [cloudReady, setCloudReady] = useState(false);

  const stateRef = useRef(state);
  const authOperationRef = useRef(0);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  const hydrateUser = useCallback(async (user, candidate, operationId) => {
    const email = (user.email || '').trim().toLowerCase();
    const remoteData = await loadCloudData(user.id);
    if (operationId !== authOperationRef.current) return null;

    let nextState;

    if (remoteData && typeof remoteData === 'object') {
      nextState = mergeWithDefaults(remoteData);
    } else {
      const local = candidate || stateRef.current;
      const localEmail = (local?.profile?.email || '').toLowerCase();

      const canMigrate =
        local &&
        localEmail === email &&
        localEmail !== GUEST_EMAIL;

      nextState = canMigrate
        ? mergeWithDefaults(local)
        : createInitialState(
            user.user_metadata?.display_name ||
              email.split('@')[0] ||
              'Athlete',
            email,
            ''
          );

      nextState = {
        ...nextState,
        isAuthenticated: true,
        profile: {
          ...nextState.profile,
          userId: user.id,
      email,
      passwordHash: '',
        },
      };

      if (operationId !== authOperationRef.current) return null;
      await saveCloudData(user.id, nextState);
      if (operationId !== authOperationRef.current) return null;
    }

    nextState = {
      ...nextState,
      isAuthenticated: true,
      profile: {
        ...nextState.profile,
        userId: user.id,
      email,
      passwordHash: '',
      },
    };

    if (operationId !== authOperationRef.current) return null;

    setState(nextState);
    setCloudUserId(user.id);
    setCloudReady(true);

    return nextState;
  }, [createInitialState, mergeWithDefaults, setState]);

  const handleRegister = useCallback(async ({
    name,
    email,
    password,
  }) => {
    const operationId = ++authOperationRef.current;
    const cleanEmail = (email || '').trim().toLowerCase();

    if (cleanEmail === GUEST_EMAIL) {
      try {
        await logoutUser();
      } catch (error) {
        console.error('Gagal menutup sesi sebelum masuk mode tamu:', error);
        throw new Error('Sesi akun sebelumnya belum berhasil ditutup. Periksa koneksi lalu coba lagi.');
      }

      if (operationId !== authOperationRef.current) return { cancelled: true };
      const guestState = createInitialState(
        name || 'Athlete',
        GUEST_EMAIL,
        ''
      );

      setCloudUserId(null);
      setCloudReady(false);
      setState({
        ...guestState,
        isAuthenticated: true,
        profile: {
          ...guestState.profile,
          isGuest: true,
          passwordHash: '',
        },
      });

      return { guest: true };
    }

    const result = await registerUser({
      name,
      email: cleanEmail,
      password,
    });

    if (operationId !== authOperationRef.current) return { cancelled: true };

    if (!result?.user) {
      throw new Error('Pendaftaran akun belum berhasil. Silakan coba lagi.');
    }

    if (!result.session) {
      return { needsEmailConfirmation: true };
    }

    const hydratedState = await hydrateUser(result.user, stateRef.current, operationId);
    if (!hydratedState) return { cancelled: true };
    return { success: true };
  }, [createInitialState, hydrateUser, setState]);

  const handleLogin = useCallback(async ({
    email,
    password,
  }) => {
    const operationId = ++authOperationRef.current;
    const result = await loginUser({ email, password });

    if (operationId !== authOperationRef.current) return false;

    if (!result?.user) {
      throw new Error('Supabase tidak mengembalikan data pengguna.');
    }

    const hydratedState = await hydrateUser(result.user, stateRef.current, operationId);
    if (!hydratedState) return false;
    return true;
  }, [hydrateUser]);

  const handleLogout = useCallback(async () => {
    const operationId = ++authOperationRef.current;
    const previousUserId = stateRef.current?.profile?.userId || null;

    setCloudReady(false);

    try {
      await logoutUser();

      if (operationId !== authOperationRef.current) return;

      setCloudUserId(null);
      setState((prev) =>
        prev ? { ...prev, isAuthenticated: false } : prev
      );
      setAuthReady(true);
    } catch (error) {
      console.error('Supabase logout:', error);

      if (operationId === authOperationRef.current) {
        if (previousUserId) {
          setCloudUserId(previousUserId);
          setCloudReady(true);
        }

        showToast('Logout gagal. Sesi akun masih dipertahankan. Periksa koneksi lalu coba lagi.', 'error');
      }
    }
  }, [setState, showToast]);

  useEffect(() => {
    let active = true;
    const operationId = ++authOperationRef.current;

    async function restoreSession() {
      try {
        const user = await getCurrentUser();

        if (!active || operationId !== authOperationRef.current) return;

        if (user) {
          await hydrateUser(user, stateRef.current, operationId);
        } else {
          if (!active || operationId !== authOperationRef.current) return;
          const local = stateRef.current;
          const isGuest =
            local?.profile?.email?.toLowerCase() === GUEST_EMAIL &&
            local?.isAuthenticated;

          setCloudUserId(null);
          setCloudReady(false);

          if (local) {
            setState({
              ...local,
              isAuthenticated: Boolean(isGuest),
            });
          }
        }
      } catch (error) {
        if (!active || operationId !== authOperationRef.current) return;
        console.error('Pemulihan sesi Supabase:', error);

        const local = stateRef.current;
        const isGuest =
          local?.profile?.email?.toLowerCase() === GUEST_EMAIL &&
          local?.isAuthenticated;

        setCloudUserId(null);
        setCloudReady(false);

        if (local) {
          setState({
            ...local,
            isAuthenticated: Boolean(isGuest),
          });
        }

        if (!isGuest) {
          showToast(
            'Sesi belum dapat diverifikasi. Periksa koneksi internet.',
            'error'
          );
        }
      } finally {
        if (active && operationId === authOperationRef.current) {
          setAuthReady(true);
        }
      }
    }

    restoreSession();

    return () => {
      active = false;
      if (operationId === authOperationRef.current) {
        authOperationRef.current++;
      }
    };
  }, [hydrateUser, setState, showToast]);

  useEffect(() => {
    if (!cloudReady || !cloudUserId || !state?.isAuthenticated) {
      return undefined;
    }
    if (state?.profile?.userId !== cloudUserId) return undefined;

    const userId = cloudUserId;
    const operationId = authOperationRef.current;
    const snapshot = state;

    const timer = setTimeout(async () => {
      if (operationId !== authOperationRef.current) return;

      try {
        await saveCloudData(userId, snapshot);
      } catch (error) {
        console.error('Sinkronisasi cloud:', error);
        showToast(
          'Sinkronisasi cloud gagal. Periksa koneksi internet.',
          'error'
        );
      }
    }, 1200);

    return () => clearTimeout(timer);
  }, [state, cloudReady, cloudUserId, showToast]);

  return {
    authReady,
    handleRegister,
    handleLogin,
    handleLogout,
  };
}
