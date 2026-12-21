
import { supabase } from './supabase';

const TABLE = 'user_app_data';

function cleanAppData(state) {
  const safeState = { ...state };

    // Informasi autentikasi tidak disimpan di JSONB.
      delete safeState.passwordHash;
        delete safeState.isAuthenticated;

          if (safeState.profile) {
              safeState.profile = { ...safeState.profile };
                  delete safeState.profile.passwordHash;
                    }

                      return safeState;
                      }

                      export async function loadCloudData(userId) {
                        const { data, error } = await supabase
                            .from(TABLE)
                                .select('data, updated_at')
                                    .eq('user_id', userId)
                                        .maybeSingle();

                                          if (error) throw error;

                                            return data?.data ?? null;
                                            }

                                            export async function saveCloudData(userId, state) {
                                              const payload = {
                                                  user_id: userId,
                                                      data: cleanAppData(state),
                                                          updated_at: new Date().toISOString(),
                                                            };

                                                              const { error } = await supabase
                                                                  .from(TABLE)
                                                                      .upsert(payload, { onConflict: 'user_id' });

                                                                        if (error) throw error;

                                                                          return true;
                                                                          }

                                                                          export async function deleteCloudData(userId) {
                                                                            const { error } = await supabase
                                                                                .from(TABLE)
                                                                                    .delete()
                                                                                        .eq('user_id', userId);

                                                                                          if (error) throw error;
                                                                                          }
                                                                                          