import { useSupabaseMraAuth } from './lib/useSupabaseMraAuth';
import React, { useState, useEffect, useMemo, useRef, useId, useCallback, Component } from 'react';
import {
  Home, Shield, Dumbbell, ScrollText, Swords, Package, Trophy, History,
  BarChart3, User, Settings, LogOut, Menu, X, Flame, Zap, Heart, Wind,
  Activity, CheckCircle2, Circle, Play, Pause, Plus, Trash2, Search,
  Wifi, WifiOff, AlertTriangle, Sparkles, ChevronRight, Lock, Clock,
  Info, Download, Upload, Star, Volume2, Eye, EyeOff, Mail, KeyRound,
  Bot, Music, Apple, Check, Send, Droplets, Moon, Sun, Calendar, Scale,
  SkipForward, SkipBack, Square, LayoutGrid, List, ShieldCheck,
  Maximize2, Minimize2, Award, Bell, BookOpen, FileJson, FileSpreadsheet,
  Waves, CloudRain, Radio, Layers, Target, Timer, Gauge, ArrowRight
} from 'lucide-react';
import {
  ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  Radar, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
  PieChart, Pie, Cell, AreaChart, Area, LineChart, Line
} from 'recharts';

// ============================================================================
// 0. CONSTANTS, VERSIONING (v6.8), TIMEZONE/STORAGE HELPERS & SAFE MIGRATION
// ============================================================================
const APP_NAME = 'MRA GYM';
const APP_DEVELOPER = 'MRA Studio';
const APP_VERSION = '7.0';
const APP_TAGLINE = 'ARISE. TRAIN. EVOLVE.';

// Local-only image slots. Put the user's approved reference photos at these paths.
// Intentionally no stock/random fallback is used when either image is missing.
const SPLASH_IMAGE_PATH = '/assets/brand/splash-reference.webp';
const DASHBOARD_HERO_IMAGE_PATH = '/assets/brand/dashboard-reference.webp';

// Non-destructive v7.0 migration: legacy stores are backed up and never deleted.
const STORAGE_KEY = 'mra_gym_v70';

const GUEST_STORAGE_KEY = `${STORAGE_KEY}_guest`;

function getStateStorageKey(state) {
  const profile = state?.profile || {};
  const email = String(profile.email || '').trim().toLowerCase();

  if (profile.isGuest || email === 'guest@mragym.local') {
    return GUEST_STORAGE_KEY;
  }

  const userId = String(profile.userId || '');
  if (userId && !userId.startsWith('mra-u-')) {
    return `${STORAGE_KEY}_user_${userId}`;
  }

  if (email) {
    return `${STORAGE_KEY}_email_${encodeURIComponent(email)}`;
  }

  return null;
}

const MIGRATION_BACKUP_PREFIX = 'mra_gym_v70_backup_';
const LEGACY_KEYS = [
  'mra_gym_v68',
  'mra_gym_v67',
  'mra_hunter_system_v6',
  'mra_hunter_system_v5',
  'mra_hunter_system_v4',
  'mra_hunter_system_v3',
  'mra_hunter_system_v2',
  'hunter_system_sandbox_v1',
];
const REMEMBER_EMAIL_KEY = 'mra_gym_remember_email';
const DEFAULT_TIMEZONE = 'Asia/Jakarta';
const TIMEZONE_OPTIONS = [
  { id: 'Asia/Jakarta', label: 'WIB — Asia/Jakarta (UTC+7)' },
  { id: 'Asia/Makassar', label: 'WITA — Asia/Makassar (UTC+8)' },
  { id: 'Asia/Jayapura', label: 'WIT — Asia/Jayapura (UTC+9)' },
  { id: 'Asia/Singapore', label: 'SGT — Asia/Singapore (UTC+8)' },
  { id: 'UTC', label: 'UTC (Universal)' },
];

// v7.0 changelog. Items distinguish implemented UI behavior from assets still awaiting user files.
const RELEASE_NOTES = [
  { badge: 'v7.0 Layout', title: 'Layout System & Dashboard Hierarchy', desc: 'Penyempurnaan ruang, grid responsif, area konten, header utility, dan prioritas informasi dashboard. Hero dashboard disiapkan untuk foto referensi lokal.' },
  { badge: 'v7.0 Design System', title: 'Premium UI Components & Accessibility', desc: 'Penyatuan gaya kartu, tombol, input, fokus keyboard, kontras, empty states, serta perilaku reduced motion.' },
  { badge: 'v7.0 Themes', title: 'Sembilan Tema Warna', desc: 'Mempertahankan enam tema lama dan menambahkan Dark Teal, Dark Gold, serta Dark Rose dengan token turunan lengkap.' },
  { badge: 'v7.0 Visual Coach', title: 'Interactive Movement Learning', desc: 'Kontrol tahap Previous/Next, indikator fase, autoplay yang dapat dihentikan, keterangan gerakan, otot target, dan panduan keselamatan.' },
  { badge: 'v7.0 Workout Library', title: '160 Exercise Records Preserved', desc: 'Delapan kategori dan seluruh 160 data latihan tetap dipertahankan. Manifest aset lokal dibuat; foto/3D individual belum dianggap selesai sebelum asetnya tersedia.' },
  { badge: 'v7.0 Brand Assets', title: 'Reference Image Slots', desc: 'Splash dan dashboard menggunakan jalur aset lokal khusus untuk foto referensi pengguna. Foto belum disertakan pada file sumber yang diterima, sehingga tidak diganti dengan gambar acak.' },
  { badge: 'v7.0 Migration', title: 'Backup-First Local Data Migration', desc: 'Migrasi dari mra_gym_v68 dan versi terdahulu ke mra_gym_v70, membuat salinan backup sebelum migrasi, melakukan verifikasi tulis-baca, dan mempertahankan storage lama.' },
  { badge: 'v7.0 Stability', title: 'Responsive & Motion Refinements', desc: 'Perbaikan transisi intro, state tampilan gambar, area sentuh, dan fallback ketika browser tidak mendukung fitur tertentu.' },
];

// Format tanggal YYYY-MM-DD sesuai timezone pilihan pengguna (default Asia/Jakarta)
const localDateISO = (dateObj = new Date()) => {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const formatDateInTimezone = (dateInput = new Date(), tz = DEFAULT_TIMEZONE) => {
  try {
    const dt = dateInput instanceof Date ? dateInput : new Date(dateInput);
    if (Number.isNaN(dt.getTime())) return localDateISO();
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: tz,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(dt);
    const y = parts.find((p) => p.type === 'year')?.value;
    const m = parts.find((p) => p.type === 'month')?.value;
    const d = parts.find((p) => p.type === 'day')?.value;
    if (y && m && d) return `${y}-${m}-${d}`;
  } catch { /* fallback to device local time */ }
  return localDateISO(dateInput instanceof Date ? dateInput : new Date());
};

const toLocalISOFromStr = (isoStr, tz = DEFAULT_TIMEZONE) => {
  if (!isoStr) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(isoStr)) return isoStr;
  return formatDateInTimezone(new Date(isoStr), tz);
};

// Shift tanggal YYYY-MM-DD secara aman tanpa bug DST/timezone
const shiftDateISO = (dateStr, deltaDays) => {
  const [y, m, d] = String(dateStr).split('-').map(Number);
  const dt = new Date(Date.UTC(y || 2026, (m || 1) - 1, (d || 1) + deltaDays));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`;
};

// Hari Senin pada minggu dari tanggal YYYY-MM-DD
const getWeekKeyMonday = (dateStr) => {
  const [y, m, d] = String(dateStr).split('-').map(Number);
  const dt = new Date(Date.UTC(y || 2026, (m || 1) - 1, d || 1));
  const day = dt.getUTCDay();
  const diffToMon = (day + 6) % 7;
  dt.setUTCDate(dt.getUTCDate() - diffToMon);
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`;
};

const KG_TO_LBS = 2.20462;
const formatWeightValue = (kg, unit = 'kg', mask = false) => {
  if (kg === '' || kg == null || Number.isNaN(Number(kg))) return '-';
  if (mask) return '•••';
  const num = Number(kg);
  return unit === 'lbs' ? `${(num * KG_TO_LBS).toFixed(1)} lbs` : `${num} kg`;
};

const safeStorageGet = (key) => {
  try { return localStorage.getItem(key); } catch { return null; }
};
const safeStorageSet = (key, val) => {
  try { localStorage.setItem(key, val); } catch { /* sandbox fallback */ }
};
const safeStorageRemove = (key) => {
  try { localStorage.removeItem(key); } catch { /* sandbox fallback */ }
};

// Hash ringan untuk kata sandi lokal
const simpleLocalHash = (input = '') => {
  let h1 = 0xdeadbeef ^ input.length;
  let h2 = 0x41c6ce57 ^ input.length;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return `mra_${(h2 >>> 0).toString(16)}${(h1 >>> 0).toString(16)}`;
};

const safeDownloadFile = (content, filename, mimeType) => {
  try {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 600);
    return true;
  } catch {
    return false;
  }
};

// Render teks format inline aman tanpa dangerouslySetInnerHTML
function renderFormattedText(text) {
  if (!text) return null;
  const lines = String(text).split('\n');
  return lines.map((line, lIdx) => {
    const parts = line.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
    return (
      <span key={lIdx} className="block min-h-[1em]">
        {parts.map((part, pIdx) => {
          if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
            return <strong key={pIdx} className="font-semibold mra-text">{part.slice(2, -2)}</strong>;
          }
          if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
            return <em key={pIdx} className="opacity-85 italic">{part.slice(1, -1)}</em>;
          }
          return <React.Fragment key={pIdx}>{part}</React.Fragment>;
        })}
      </span>
    );
  });
}

// ============================================================================
// 1. GLOBAL DESIGN SYSTEM & 6 PREMIUM THEME PRESETS (DARK & LIGHT)
// ============================================================================
const THEME_PRESETS = {
  dark_blue: {
    id: 'dark_blue',
    name: 'Dark Blue',
    desc: 'Deep Obsidian & Navy dengan kilau Electric Blue futuristik.',
    isLight: false,
    previewSwatches: ['#03060E', '#0E1930', '#00D4FF', '#7C3AED'],
    tokens: {
      '--background': '#03060E',
      '--background-glow-1': 'rgba(0, 212, 255, 0.16)',
      '--background-glow-2': 'rgba(124, 58, 237, 0.15)',
      '--surface': '#070E1D',
      '--surface-glass': 'rgba(10, 18, 36, 0.78)',
      '--surface-secondary': '#0E1930',
      '--card-background': 'rgba(10, 18, 35, 0.88)',
      '--card-background-alt': '#12203B',
      '--text-primary': '#F8FAFC',
      '--text-secondary': '#CBD5E1',
      '--text-muted': '#8BA0BE',
      '--border-color': 'rgba(191, 219, 254, 0.13)',
      '--border-specular': 'rgba(255, 255, 255, 0.12)',
      '--border-strong': 'rgba(0, 212, 255, 0.48)',
      '--accent-primary': '#00D4FF',
      '--accent-secondary': '#8B5CF6',
      '--accent-soft': 'rgba(0, 212, 255, 0.13)',
      '--accent-border': 'rgba(0, 212, 255, 0.36)',
      '--button-background': 'linear-gradient(135deg, #00D4FF 0%, #2563EB 54%, #7C3AED 100%)',
      '--button-text': '#020B14',
      '--sidebar-background': 'rgba(5, 10, 22, 0.94)',
      '--header-background': 'rgba(5, 10, 22, 0.84)',
      '--navigation-background': 'rgba(5, 10, 22, 0.96)',
      '--chart-primary': '#00D4FF',
      '--chart-secondary': '#8B5CF6',
      '--chart-tertiary': '#38BDF8',
      '--chart-quaternary': '#34D399',
      '--chart-fifth': '#F97316',
      '--chart-grid': 'rgba(148, 163, 184, 0.14)',
      '--chart-tooltip-bg': '#091225',
      '--chart-tooltip-text': '#F8FAFC',
      '--input-background': 'rgba(5, 10, 21, 0.9)',
      '--input-text': '#F8FAFC',
      '--modal-background': '#0B1426',
      '--modal-overlay': 'rgba(2, 5, 14, 0.84)',
      '--shadow-color': 'rgba(0, 0, 0, 0.55)',
      '--glow-shadow': 'rgba(0, 212, 255, 0.24)',
      '--hero-bg': 'linear-gradient(135deg, #081834 0%, #060C1A 52%, #1A1342 100%)',
      '--badge-soft': 'rgba(139, 92, 246, 0.17)',
      '--success': '#34D399',
      '--success-soft': 'rgba(52, 211, 153, 0.14)',
      '--warning': '#F59E0B',
      '--warning-soft': 'rgba(245, 158, 11, 0.15)',
      '--danger': '#F43F5E',
      '--danger-soft': 'rgba(244, 63, 94, 0.15)',
      '--flame-a': '#F97316',
      '--flame-b': '#FACC15',
    },
  },
  dark_purple: {
    id: 'dark_purple',
    name: 'Dark Purple',
    desc: 'Obsidian kosmik dengan aksen violet & magenta neon.',
    isLight: false,
    previewSwatches: ['#070410', '#180F2E', '#A855F7', '#E879F9'],
    tokens: {
      '--background': '#070410',
      '--background-glow-1': 'rgba(168, 85, 247, 0.19)',
      '--background-glow-2': 'rgba(232, 121, 249, 0.13)',
      '--surface': '#0F081F',
      '--surface-glass': 'rgba(18, 10, 36, 0.78)',
      '--surface-secondary': '#180F2E',
      '--card-background': 'rgba(18, 10, 36, 0.88)',
      '--card-background-alt': '#201240',
      '--text-primary': '#F5F3FF',
      '--text-secondary': '#D3C5F2',
      '--text-muted': '#9A88C2',
      '--border-color': 'rgba(192, 132, 252, 0.18)',
      '--border-specular': 'rgba(245, 243, 255, 0.11)',
      '--border-strong': 'rgba(168, 85, 247, 0.5)',
      '--accent-primary': '#A855F7',
      '--accent-secondary': '#E879F9',
      '--accent-soft': 'rgba(168, 85, 247, 0.16)',
      '--accent-border': 'rgba(168, 85, 247, 0.42)',
      '--button-background': 'linear-gradient(135deg, #A855F7 0%, #C026D3 54%, #E879F9 100%)',
      '--button-text': '#FFFFFF',
      '--sidebar-background': 'rgba(11, 6, 22, 0.94)',
      '--header-background': 'rgba(9, 5, 18, 0.85)',
      '--navigation-background': 'rgba(11, 6, 22, 0.96)',
      '--chart-primary': '#A855F7',
      '--chart-secondary': '#E879F9',
      '--chart-tertiary': '#818CF8',
      '--chart-quaternary': '#38BDF8',
      '--chart-fifth': '#F97316',
      '--chart-grid': 'rgba(192, 132, 252, 0.15)',
      '--chart-tooltip-bg': '#150C2A',
      '--chart-tooltip-text': '#F5F3FF',
      '--input-background': 'rgba(10, 5, 21, 0.9)',
      '--input-text': '#F5F3FF',
      '--modal-background': '#130B27',
      '--modal-overlay': 'rgba(5, 2, 12, 0.84)',
      '--shadow-color': 'rgba(0, 0, 0, 0.56)',
      '--glow-shadow': 'rgba(168, 85, 247, 0.28)',
      '--hero-bg': 'linear-gradient(135deg, #210E42 0%, #0B0619 55%, #300F42 100%)',
      '--badge-soft': 'rgba(168, 85, 247, 0.18)',
      '--success': '#34D399',
      '--success-soft': 'rgba(52, 211, 153, 0.15)',
      '--warning': '#F59E0B',
      '--warning-soft': 'rgba(245, 158, 11, 0.15)',
      '--danger': '#FB7185',
      '--danger-soft': 'rgba(251, 113, 133, 0.16)',
      '--flame-a': '#F97316',
      '--flame-b': '#FACC15',
    },
  },
  dark_orange: {
    id: 'dark_orange',
    name: 'Dark Orange',
    desc: 'Obsidian sporty hangat dengan aksen energi oranye & amber.',
    isLight: false,
    previewSwatches: ['#0B0604', '#22140B', '#F97316', '#F59E0B'],
    tokens: {
      '--background': '#0B0604',
      '--background-glow-1': 'rgba(249, 115, 22, 0.17)',
      '--background-glow-2': 'rgba(245, 158, 11, 0.12)',
      '--surface': '#140B06',
      '--surface-glass': 'rgba(26, 14, 8, 0.78)',
      '--surface-secondary': '#22140B',
      '--card-background': 'rgba(25, 14, 7, 0.9)',
      '--card-background-alt': '#2B190D',
      '--text-primary': '#FFF7ED',
      '--text-secondary': '#E8CEB6',
      '--text-muted': '#B99274',
      '--border-color': 'rgba(251, 146, 60, 0.2)',
      '--border-specular': 'rgba(255, 247, 237, 0.1)',
      '--border-strong': 'rgba(249, 115, 22, 0.52)',
      '--accent-primary': '#F97316',
      '--accent-secondary': '#F59E0B',
      '--accent-soft': 'rgba(249, 115, 22, 0.16)',
      '--accent-border': 'rgba(249, 115, 22, 0.44)',
      '--button-background': 'linear-gradient(135deg, #F97316 0%, #EA580C 52%, #F59E0B 100%)',
      '--button-text': '#1A0B02',
      '--sidebar-background': 'rgba(15, 8, 4, 0.94)',
      '--header-background': 'rgba(12, 7, 3, 0.85)',
      '--navigation-background': 'rgba(15, 8, 4, 0.96)',
      '--chart-primary': '#F97316',
      '--chart-secondary': '#F59E0B',
      '--chart-tertiary': '#FB923C',
      '--chart-quaternary': '#34D399',
      '--chart-fifth': '#EF4444',
      '--chart-grid': 'rgba(251, 146, 60, 0.16)',
      '--chart-tooltip-bg': '#201209',
      '--chart-tooltip-text': '#FFF7ED',
      '--input-background': 'rgba(14, 7, 3, 0.9)',
      '--input-text': '#FFF7ED',
      '--modal-background': '#1D1008',
      '--modal-overlay': 'rgba(8, 3, 1, 0.84)',
      '--shadow-color': 'rgba(0, 0, 0, 0.55)',
      '--glow-shadow': 'rgba(249, 115, 22, 0.26)',
      '--hero-bg': 'linear-gradient(135deg, #361706 0%, #120904 56%, #3A2006 100%)',
      '--badge-soft': 'rgba(249, 115, 22, 0.16)',
      '--success': '#4ADE80',
      '--success-soft': 'rgba(74, 222, 128, 0.14)',
      '--warning': '#FACC15',
      '--warning-soft': 'rgba(250, 204, 21, 0.15)',
      '--danger': '#FB7185',
      '--danger-soft': 'rgba(251, 113, 133, 0.16)',
      '--flame-a': '#F97316',
      '--flame-b': '#FDE047',
    },
  },
  dark_red: {
    id: 'dark_red',
    name: 'Dark Red',
    desc: 'Crimson obsidian modern dengan ketegasan atletik.',
    isLight: false,
    previewSwatches: ['#0B0406', '#240D13', '#EF4444', '#FB7185'],
    tokens: {
      '--background': '#0B0406',
      '--background-glow-1': 'rgba(239, 68, 68, 0.17)',
      '--background-glow-2': 'rgba(225, 29, 72, 0.12)',
      '--surface': '#15080B',
      '--surface-glass': 'rgba(26, 10, 14, 0.78)',
      '--surface-secondary': '#240D13',
      '--card-background': 'rgba(26, 10, 14, 0.9)',
      '--card-background-alt': '#2C1118',
      '--text-primary': '#FFF1F2',
      '--text-secondary': '#E9C2C9',
      '--text-muted': '#B88790',
      '--border-color': 'rgba(248, 113, 113, 0.2)',
      '--border-specular': 'rgba(255, 241, 242, 0.1)',
      '--border-strong': 'rgba(239, 68, 68, 0.5)',
      '--accent-primary': '#EF4444',
      '--accent-secondary': '#FB7185',
      '--accent-soft': 'rgba(239, 68, 68, 0.16)',
      '--accent-border': 'rgba(239, 68, 68, 0.44)',
      '--button-background': 'linear-gradient(135deg, #EF4444 0%, #DC2626 52%, #F43F5E 100%)',
      '--button-text': '#FFFFFF',
      '--sidebar-background': 'rgba(17, 7, 10, 0.94)',
      '--header-background': 'rgba(13, 5, 7, 0.85)',
      '--navigation-background': 'rgba(17, 7, 10, 0.96)',
      '--chart-primary': '#EF4444',
      '--chart-secondary': '#FB7185',
      '--chart-tertiary': '#F97316',
      '--chart-quaternary': '#34D399',
      '--chart-fifth': '#A855F7',
      '--chart-grid': 'rgba(248, 113, 113, 0.15)',
      '--chart-tooltip-bg': '#200C11',
      '--chart-tooltip-text': '#FFF1F2',
      '--input-background': 'rgba(15, 5, 8, 0.9)',
      '--input-text': '#FFF1F2',
      '--modal-background': '#1D0B10',
      '--modal-overlay': 'rgba(8, 2, 4, 0.84)',
      '--shadow-color': 'rgba(0, 0, 0, 0.56)',
      '--glow-shadow': 'rgba(239, 68, 68, 0.25)',
      '--hero-bg': 'linear-gradient(135deg, #3A0C16 0%, #110508 58%, #310F1B 100%)',
      '--badge-soft': 'rgba(239, 68, 68, 0.16)',
      '--success': '#34D399',
      '--success-soft': 'rgba(52, 211, 153, 0.15)',
      '--warning': '#FBBF24',
      '--warning-soft': 'rgba(251, 191, 36, 0.15)',
      '--danger': '#FCA5A5',
      '--danger-soft': 'rgba(252, 165, 165, 0.16)',
      '--flame-a': '#F97316',
      '--flame-b': '#FACC15',
    },
  },
  dark_green: {
    id: 'dark_green',
    name: 'Dark Green',
    desc: 'Emerald gelap segar bernuansa vitalitas & pemulihan.',
    isLight: false,
    previewSwatches: ['#040A08', '#0F221B', '#10B981', '#2DD4BF'],
    tokens: {
      '--background': '#040A08',
      '--background-glow-1': 'rgba(16, 185, 129, 0.16)',
      '--background-glow-2': 'rgba(45, 212, 191, 0.12)',
      '--surface': '#08140F',
      '--surface-glass': 'rgba(10, 24, 19, 0.78)',
      '--surface-secondary': '#0F221B',
      '--card-background': 'rgba(10, 25, 19, 0.9)',
      '--card-background-alt': '#142D23',
      '--text-primary': '#ECFDF5',
      '--text-secondary': '#B6DFD2',
      '--text-muted': '#7AA899',
      '--border-color': 'rgba(52, 211, 153, 0.19)',
      '--border-specular': 'rgba(236, 253, 245, 0.1)',
      '--border-strong': 'rgba(16, 185, 129, 0.48)',
      '--accent-primary': '#10B981',
      '--accent-secondary': '#2DD4BF',
      '--accent-soft': 'rgba(16, 185, 129, 0.15)',
      '--accent-border': 'rgba(16, 185, 129, 0.42)',
      '--button-background': 'linear-gradient(135deg, #10B981 0%, #059669 52%, #2DD4BF 100%)',
      '--button-text': '#031710',
      '--sidebar-background': 'rgba(6, 16, 12, 0.94)',
      '--header-background': 'rgba(4, 12, 9, 0.85)',
      '--navigation-background': 'rgba(6, 16, 12, 0.96)',
      '--chart-primary': '#10B981',
      '--chart-secondary': '#2DD4BF',
      '--chart-tertiary': '#34D399',
      '--chart-quaternary': '#38BDF8',
      '--chart-fifth': '#F97316',
      '--chart-grid': 'rgba(52, 211, 153, 0.15)',
      '--chart-tooltip-bg': '#0A1913',
      '--chart-tooltip-text': '#ECFDF5',
      '--input-background': 'rgba(5, 15, 11, 0.9)',
      '--input-text': '#ECFDF5',
      '--modal-background': '#0D1D16',
      '--modal-overlay': 'rgba(2, 8, 5, 0.84)',
      '--shadow-color': 'rgba(0, 0, 0, 0.52)',
      '--glow-shadow': 'rgba(16, 185, 129, 0.24)',
      '--hero-bg': 'linear-gradient(135deg, #092F23 0%, #05110C 58%, #0C2A2E 100%)',
      '--badge-soft': 'rgba(16, 185, 129, 0.16)',
      '--success': '#4ADE80',
      '--success-soft': 'rgba(74, 222, 128, 0.14)',
      '--warning': '#F59E0B',
      '--warning-soft': 'rgba(245, 158, 11, 0.15)',
      '--danger': '#FB7185',
      '--danger-soft': 'rgba(251, 113, 133, 0.16)',
      '--flame-a': '#F97316',
      '--flame-b': '#FACC15',
    },
  },
  light: {
    id: 'light',
    name: 'Light Mode',
    desc: 'Studio terang bersih berkonsep luxury fitness kontras tinggi.',
    isLight: true,
    previewSwatches: ['#F3F6FB', '#FFFFFF', '#0284C7', '#4F46E5'],
    tokens: {
      '--background': '#F3F6FB',
      '--background-glow-1': 'rgba(2, 132, 199, 0.09)',
      '--background-glow-2': 'rgba(79, 70, 229, 0.08)',
      '--surface': '#FFFFFF',
      '--surface-glass': 'rgba(255, 255, 255, 0.86)',
      '--surface-secondary': '#EAF0F9',
      '--card-background': 'rgba(255, 255, 255, 0.96)',
      '--card-background-alt': '#F7FAFE',
      '--text-primary': '#0F172A',
      '--text-secondary': '#334155',
      '--text-muted': '#5B6B82',
      '--border-color': '#CBD5E1',
      '--border-specular': 'rgba(255, 255, 255, 0.98)',
      '--border-strong': '#0284C7',
      '--accent-primary': '#0284C7',
      '--accent-secondary': '#4F46E5',
      '--accent-soft': 'rgba(2, 132, 199, 0.11)',
      '--accent-border': 'rgba(2, 132, 199, 0.36)',
      '--button-background': 'linear-gradient(135deg, #0284C7 0%, #2563EB 54%, #4F46E5 100%)',
      '--button-text': '#FFFFFF',
      '--sidebar-background': 'rgba(255, 255, 255, 0.96)',
      '--header-background': 'rgba(255, 255, 255, 0.9)',
      '--navigation-background': 'rgba(255, 255, 255, 0.97)',
      '--chart-primary': '#0284C7',
      '--chart-secondary': '#4F46E5',
      '--chart-tertiary': '#0EA5E9',
      '--chart-quaternary': '#059669',
      '--chart-fifth': '#EA580C',
      '--chart-grid': 'rgba(15, 23, 42, 0.1)',
      '--chart-tooltip-bg': '#FFFFFF',
      '--chart-tooltip-text': '#0F172A',
      '--input-background': '#F8FAFD',
      '--input-text': '#0F172A',
      '--modal-background': '#FFFFFF',
      '--modal-overlay': 'rgba(15, 23, 42, 0.5)',
      '--shadow-color': 'rgba(15, 23, 42, 0.09)',
      '--glow-shadow': 'rgba(2, 132, 199, 0.16)',
      '--hero-bg': 'linear-gradient(135deg, #E0F2FE 0%, #FFFFFF 54%, #E0E7FF 100%)',
      '--badge-soft': 'rgba(79, 70, 229, 0.1)',
      '--success': '#047857',
      '--success-soft': 'rgba(5, 150, 105, 0.12)',
      '--warning': '#B45309',
      '--warning-soft': 'rgba(217, 119, 6, 0.12)',
      '--danger': '#DC2626',
      '--danger-soft': 'rgba(220, 38, 38, 0.1)',
      '--flame-a': '#EA580C',
      '--flame-b': '#F59E0B',
    },
  },
};


// Three additional themes inherit the complete v6.8 token contract, then override
// every semantic palette family so all existing screens/components update together.
const extendThemePreset = (baseId, preset) => {
  const base = THEME_PRESETS[baseId];
  return {
    ...base,
    ...preset,
    tokens: {
      ...base.tokens,
      ...preset.tokens,
    },
  };
};

THEME_PRESETS.dark_teal = extendThemePreset('dark_green', {
  id: 'dark_teal', name: 'Dark Teal',
  desc: 'Deep teal dan emerald gelap dengan highlight cyan-aqua.', isLight: false,
  previewSwatches: ['#041316', '#0A292B', '#20C9B7', '#67E8F9'],
  tokens: {
    '--background': '#041316', '--background-glow-1': 'rgba(32,201,183,0.16)', '--background-glow-2': 'rgba(103,232,249,0.11)',
    '--surface': '#071D20', '--surface-glass': 'rgba(7,29,32,0.84)', '--surface-secondary': '#0A292B',
    '--card-background': 'rgba(8,31,34,0.92)', '--card-background-alt': '#10383A',
    '--text-primary': '#E8FFFC', '--text-secondary': '#B9E6E0', '--text-muted': '#81B9B3',
    '--border-color': 'rgba(103,232,249,0.16)', '--border-specular': 'rgba(232,255,252,0.11)', '--border-strong': 'rgba(32,201,183,0.52)',
    '--accent-primary': '#20C9B7', '--accent-secondary': '#67E8F9', '--accent-soft': 'rgba(32,201,183,0.15)', '--accent-border': 'rgba(32,201,183,0.42)',
    '--button-background': 'linear-gradient(135deg,#20C9B7 0%,#0D9488 58%,#67E8F9 100%)', '--button-text': '#03201E',
    '--sidebar-background': 'rgba(5,23,25,0.96)', '--header-background': 'rgba(5,23,25,0.88)', '--navigation-background': 'rgba(5,23,25,0.97)',
    '--chart-primary': '#20C9B7', '--chart-secondary': '#67E8F9', '--chart-tertiary': '#2DD4BF', '--chart-quaternary': '#A3E635', '--chart-fifth': '#F59E0B',
    '--chart-grid': 'rgba(103,232,249,0.14)', '--chart-tooltip-bg': '#082326', '--chart-tooltip-text': '#E8FFFC',
    '--input-background': 'rgba(4,20,22,0.96)', '--input-text': '#E8FFFC', '--modal-background': '#092326', '--modal-overlay': 'rgba(1,11,13,0.86)',
    '--shadow-color': 'rgba(0,0,0,0.54)', '--glow-shadow': 'rgba(32,201,183,0.23)', '--hero-bg': 'linear-gradient(135deg,#0C3A3A 0%,#061B1F 58%,#0C3035 100%)',
    '--badge-soft': 'rgba(32,201,183,0.17)', '--success': '#5EEAD4', '--success-soft': 'rgba(94,234,212,0.15)',
    '--warning': '#FBBF24', '--warning-soft': 'rgba(251,191,36,0.15)', '--danger': '#FB7185', '--danger-soft': 'rgba(251,113,133,0.15)',
    '--flame-a': '#FB923C', '--flame-b': '#FDE047',
  },
});

THEME_PRESETS.dark_gold = extendThemePreset('dark_orange', {
  id: 'dark_gold', name: 'Dark Gold',
  desc: 'Obsidian mewah dengan champagne gold dan antique gold.', isLight: false,
  previewSwatches: ['#100D08', '#292115', '#D6B66A', '#F2DCA0'],
  tokens: {
    '--background': '#100D08', '--background-glow-1': 'rgba(214,182,106,0.16)', '--background-glow-2': 'rgba(242,220,160,0.09)',
    '--surface': '#19140C', '--surface-glass': 'rgba(25,20,12,0.84)', '--surface-secondary': '#292115',
    '--card-background': 'rgba(27,22,13,0.94)', '--card-background-alt': '#352A18',
    '--text-primary': '#FFF9E9', '--text-secondary': '#E7D9B8', '--text-muted': '#B9A57A',
    '--border-color': 'rgba(214,182,106,0.2)', '--border-specular': 'rgba(255,249,233,0.1)', '--border-strong': 'rgba(214,182,106,0.55)',
    '--accent-primary': '#D6B66A', '--accent-secondary': '#F2DCA0', '--accent-soft': 'rgba(214,182,106,0.16)', '--accent-border': 'rgba(214,182,106,0.43)',
    '--button-background': 'linear-gradient(135deg,#E5C77A 0%,#B58B3B 56%,#F2DCA0 100%)', '--button-text': '#1B1408',
    '--sidebar-background': 'rgba(17,14,9,0.96)', '--header-background': 'rgba(17,14,9,0.9)', '--navigation-background': 'rgba(17,14,9,0.97)',
    '--chart-primary': '#D6B66A', '--chart-secondary': '#F2DCA0', '--chart-tertiary': '#B58B3B', '--chart-quaternary': '#8DAA72', '--chart-fifth': '#C08457',
    '--chart-grid': 'rgba(214,182,106,0.15)', '--chart-tooltip-bg': '#211A0F', '--chart-tooltip-text': '#FFF9E9',
    '--input-background': 'rgba(16,13,8,0.96)', '--input-text': '#FFF9E9', '--modal-background': '#211A0F', '--modal-overlay': 'rgba(6,4,2,0.87)',
    '--shadow-color': 'rgba(0,0,0,0.58)', '--glow-shadow': 'rgba(214,182,106,0.2)', '--hero-bg': 'linear-gradient(135deg,#44351A 0%,#171108 56%,#33240F 100%)',
    '--badge-soft': 'rgba(214,182,106,0.17)', '--success': '#86B985', '--success-soft': 'rgba(134,185,133,0.15)',
    '--warning': '#E8C46B', '--warning-soft': 'rgba(232,196,107,0.15)', '--danger': '#E87878', '--danger-soft': 'rgba(232,120,120,0.15)',
    '--flame-a': '#F08A3C', '--flame-b': '#F6D36F',
  },
});

THEME_PRESETS.dark_rose = extendThemePreset('dark_red', {
  id: 'dark_rose', name: 'Dark Rose',
  desc: 'Deep burgundy dengan rose red, soft pink, dan rose-gold.', isLight: false,
  previewSwatches: ['#14080E', '#32101F', '#E65B83', '#F4B5C7'],
  tokens: {
    '--background': '#14080E', '--background-glow-1': 'rgba(230,91,131,0.16)', '--background-glow-2': 'rgba(244,181,199,0.1)',
    '--surface': '#1E0B14', '--surface-glass': 'rgba(30,11,20,0.84)', '--surface-secondary': '#32101F',
    '--card-background': 'rgba(33,12,22,0.93)', '--card-background-alt': '#42172B',
    '--text-primary': '#FFF1F5', '--text-secondary': '#EBCBD5', '--text-muted': '#B98D9D',
    '--border-color': 'rgba(244,181,199,0.18)', '--border-specular': 'rgba(255,241,245,0.1)', '--border-strong': 'rgba(230,91,131,0.54)',
    '--accent-primary': '#E65B83', '--accent-secondary': '#F4B5C7', '--accent-soft': 'rgba(230,91,131,0.16)', '--accent-border': 'rgba(230,91,131,0.42)',
    '--button-background': 'linear-gradient(135deg,#E65B83 0%,#BE3B69 56%,#F4B5C7 100%)', '--button-text': '#250B15',
    '--sidebar-background': 'rgba(20,8,14,0.96)', '--header-background': 'rgba(20,8,14,0.89)', '--navigation-background': 'rgba(20,8,14,0.97)',
    '--chart-primary': '#E65B83', '--chart-secondary': '#F4B5C7', '--chart-tertiary': '#C84D79', '--chart-quaternary': '#A78BFA', '--chart-fifth': '#F59E0B',
    '--chart-grid': 'rgba(244,181,199,0.14)', '--chart-tooltip-bg': '#260E19', '--chart-tooltip-text': '#FFF1F5',
    '--input-background': 'rgba(19,7,13,0.96)', '--input-text': '#FFF1F5', '--modal-background': '#260E19', '--modal-overlay': 'rgba(8,2,5,0.87)',
    '--shadow-color': 'rgba(0,0,0,0.57)', '--glow-shadow': 'rgba(230,91,131,0.22)', '--hero-bg': 'linear-gradient(135deg,#4A172B 0%,#1A0912 56%,#3A1128 100%)',
    '--badge-soft': 'rgba(230,91,131,0.17)', '--success': '#6ED6A2', '--success-soft': 'rgba(110,214,162,0.14)',
    '--warning': '#F4C46A', '--warning-soft': 'rgba(244,196,106,0.15)', '--danger': '#FB7185', '--danger-soft': 'rgba(251,113,133,0.16)',
    '--flame-a': '#F97316', '--flame-b': '#FCD34D',
  },
});

const getTheme = (id, accentOverride = '') => {
  const base = THEME_PRESETS[id] || THEME_PRESETS.dark_blue;
  if (!accentOverride || !/^#[0-9a-fA-F]{6}$/.test(accentOverride)) return base;
  return {
    ...base,
    tokens: {
      ...base.tokens,
      '--accent-primary': accentOverride,
      '--border-strong': accentOverride,
      '--accent-border': `${accentOverride}66`,
      '--accent-soft': `${accentOverride}20`,
      '--chart-primary': accentOverride,
      '--button-background': `linear-gradient(135deg, ${accentOverride} 0%, ${base.tokens['--accent-secondary']} 100%)`,
    },
  };
};

const CATEGORIES = ['Chest', 'Back', 'Shoulder', 'Arms', 'Legs', 'Core', 'Cardio', 'Mobility'];
const CATEGORY_LABELS = {
  Chest: 'Chest',
  Back: 'Back',
  Shoulder: 'Shoulder',
  Arms: 'Arms',
  Legs: 'Legs',
  Core: 'Core & Abs',
  Cardio: 'Cardio',
  Mobility: 'Mobility & Flexibility',
};
const WEEKDAYS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

// Mapping kategori & target otot -> grup otot di Muscle Map
const MUSCLE_GROUPS = [
  { id: 'chest', label: 'Chest (Pectoralis)', view: 'front', keywords: ['pectoral', 'chest'] },
  { id: 'front_shoulder', label: 'Front Shoulder (Deltoid)', view: 'front', keywords: ['anterior deltoid', 'lateral deltoid', 'all deltoid', 'deltoid', 'shoulder'] },
  { id: 'biceps', label: 'Biceps & Forearms', view: 'front', keywords: ['biceps', 'brachialis', 'brachioradialis', 'forearm', 'grip'] },
  { id: 'abs', label: 'Core & Abs', view: 'front', keywords: ['abdominis', 'oblique', 'core', 'hip flexor', 'iliopsoas'] },
  { id: 'quads', label: 'Quadriceps & Thighs', view: 'front', keywords: ['quadriceps', 'quad', 'adductor', 'inner thigh'] },
  { id: 'calves', label: 'Calves & Ankles', view: 'both', keywords: ['gastrocnemius', 'soleus', 'calv', 'ankle', 'achilles'] },
  { id: 'traps', label: 'Traps & Upper Back', view: 'back', keywords: ['trapezius', 'traps', 'rhomboid', 'mid back', 'upper back', 'scapula', 'rotator'] },
  { id: 'lats', label: 'Lats (Latissimus Dorsi)', view: 'back', keywords: ['latissimus', 'lats', 'teres'] },
  { id: 'rear_shoulder', label: 'Rear Shoulder', view: 'back', keywords: ['posterior deltoid', 'rear deltoid'] },
  { id: 'triceps', label: 'Triceps', view: 'back', keywords: ['triceps'] },
  { id: 'lower_back', label: 'Lower Back (Spine)', view: 'back', keywords: ['erector spinae', 'lower back', 'spine', 'thoracic', 'lumbar'] },
  { id: 'glutes', label: 'Glutes & Hips', view: 'back', keywords: ['glute', 'piriformis', 'hip'] },
  { id: 'hamstrings', label: 'Hamstrings', view: 'back', keywords: ['hamstring'] },
];

function extractExerciseMuscleIds(ex) {
  const primText = `${ex?.targetMuscle || ''} ${ex?.category || ''}`.toLowerCase();
  const secText = `${ex?.secondaryMuscle || ''}`.toLowerCase();
  const primary = [];
  const secondary = [];
  MUSCLE_GROUPS.forEach((mg) => {
    if (mg.keywords.some((kw) => primText.includes(kw))) primary.push(mg.id);
    else if (mg.keywords.some((kw) => secText.includes(kw))) secondary.push(mg.id);
  });
  if (primary.length === 0) {
    if (ex?.category === 'Chest') primary.push('chest');
    else if (ex?.category === 'Back') primary.push('lats', 'traps');
    else if (ex?.category === 'Shoulder') primary.push('front_shoulder');
    else if (ex?.category === 'Arms') primary.push('biceps', 'triceps');
    else if (ex?.category === 'Legs') primary.push('quads', 'glutes');
    else if (ex?.category === 'Core') primary.push('abs');
    else if (ex?.category === 'Cardio') primary.push('quads', 'calves', 'abs');
    else primary.push('lower_back', 'glutes');
  }
  return { primary: Array.from(new Set(primary)), secondary: Array.from(new Set(secondary)) };
}

// ============================================================================
// 2. OFFICIAL WHO 2007 BMI-FOR-AGE (5-19 YEARS) REFERENCE TABLE
// ============================================================================
const WHO_BMIFA_BOYS = [
  [5.08, 12.1, 13.0, 14.1, 15.3, 16.6, 18.3, 20.2],
  [6.0, 12.1, 13.0, 14.1, 15.3, 16.8, 18.5, 20.7],
  [6.5, 12.2, 13.1, 14.1, 15.4, 16.9, 18.7, 21.1],
  [7.0, 12.3, 13.1, 14.2, 15.5, 17.0, 19.0, 21.6],
  [7.5, 12.3, 13.2, 14.3, 15.6, 17.2, 19.3, 22.1],
  [8.0, 12.4, 13.3, 14.4, 15.7, 17.4, 19.7, 22.8],
  [8.5, 12.5, 13.4, 14.5, 15.9, 17.7, 20.1, 23.5],
  [9.0, 12.6, 13.5, 14.6, 16.0, 17.9, 20.5, 24.3],
  [9.5, 12.7, 13.6, 14.8, 16.2, 18.2, 20.9, 25.1],
  [10.0, 12.8, 13.7, 14.9, 16.4, 18.5, 21.4, 26.1],
  [10.5, 12.9, 13.9, 15.1, 16.7, 18.8, 21.9, 27.0],
  [11.0, 13.1, 14.1, 15.3, 16.9, 19.2, 22.5, 28.0],
  [11.5, 13.2, 14.2, 15.5, 17.2, 19.5, 23.0, 29.0],
  [12.0, 13.4, 14.5, 15.8, 17.5, 19.9, 23.6, 30.0],
  [12.5, 13.6, 14.7, 16.1, 17.9, 20.4, 24.2, 30.9],
  [13.0, 13.8, 14.9, 16.4, 18.2, 20.8, 24.8, 31.7],
  [13.5, 14.0, 15.2, 16.7, 18.6, 21.3, 25.3, 32.4],
  [14.0, 14.3, 15.5, 17.0, 19.0, 21.8, 25.9, 33.1],
  [14.5, 14.5, 15.7, 17.3, 19.4, 22.2, 26.5, 33.6],
  [15.0, 14.7, 16.0, 17.6, 19.8, 22.7, 27.0, 34.1],
  [15.5, 14.9, 16.3, 18.0, 20.1, 23.1, 27.4, 34.5],
  [16.0, 15.1, 16.5, 18.2, 20.5, 23.5, 27.9, 34.8],
  [16.5, 15.3, 16.7, 18.5, 20.8, 23.9, 28.3, 35.0],
  [17.0, 15.4, 16.9, 18.8, 21.1, 24.3, 28.6, 35.2],
  [17.5, 15.6, 17.1, 19.0, 21.4, 24.6, 29.0, 35.3],
  [18.0, 15.7, 17.3, 19.2, 21.7, 24.9, 29.2, 35.4],
  [18.5, 15.8, 17.4, 19.4, 22.0, 25.2, 29.5, 35.5],
  [19.0, 15.9, 17.6, 19.6, 22.2, 25.4, 29.7, 35.5],
];

const WHO_BMIFA_GIRLS = [
  [5.08, 11.8, 12.7, 13.9, 15.2, 16.9, 18.9, 21.3],
  [6.0, 11.7, 12.7, 13.9, 15.3, 17.0, 19.2, 22.1],
  [6.5, 11.7, 12.7, 13.9, 15.3, 17.1, 19.5, 22.7],
  [7.0, 11.8, 12.7, 13.9, 15.4, 17.3, 19.8, 23.3],
  [7.5, 11.8, 12.8, 14.0, 15.5, 17.5, 20.1, 24.0],
  [8.0, 11.9, 12.9, 14.1, 15.7, 17.7, 20.6, 24.8],
  [8.5, 12.0, 13.0, 14.3, 15.9, 18.0, 21.0, 25.6],
  [9.0, 12.1, 13.1, 14.4, 16.1, 18.3, 21.5, 26.5],
  [9.5, 12.2, 13.3, 14.6, 16.3, 18.7, 22.0, 27.5],
  [10.0, 12.4, 13.5, 14.8, 16.6, 19.0, 22.6, 28.4],
  [10.5, 12.5, 13.7, 15.1, 16.9, 19.4, 23.1, 29.3],
  [11.0, 12.7, 13.9, 15.3, 17.2, 19.9, 23.7, 30.2],
  [11.5, 12.9, 14.1, 15.6, 17.6, 20.3, 24.3, 31.1],
  [12.0, 13.2, 14.4, 16.0, 18.0, 20.8, 25.0, 31.9],
  [12.5, 13.4, 14.7, 16.3, 18.4, 21.3, 25.6, 32.7],
  [13.0, 13.6, 14.9, 16.6, 18.8, 21.8, 26.2, 33.4],
  [13.5, 13.8, 15.2, 16.9, 19.2, 22.3, 26.8, 34.1],
  [14.0, 14.0, 15.4, 17.2, 19.6, 22.7, 27.3, 34.7],
  [14.5, 14.2, 15.7, 17.5, 19.9, 23.1, 27.8, 35.1],
  [15.0, 14.4, 15.9, 17.8, 20.2, 23.5, 28.2, 35.5],
  [15.5, 14.5, 16.0, 18.0, 20.5, 23.8, 28.6, 35.8],
  [16.0, 14.6, 16.2, 18.2, 20.7, 24.1, 28.9, 36.1],
  [16.5, 14.7, 16.3, 18.3, 20.9, 24.3, 29.1, 36.2],
  [17.0, 14.7, 16.4, 18.4, 21.0, 24.5, 29.3, 36.3],
  [17.5, 14.7, 16.4, 18.5, 21.2, 24.6, 29.4, 36.3],
  [18.0, 14.7, 16.4, 18.6, 21.3, 24.8, 29.5, 36.3],
  [18.5, 14.7, 16.5, 18.6, 21.3, 24.9, 29.6, 36.2],
  [19.0, 14.7, 16.5, 18.7, 21.4, 25.0, 29.7, 36.2],
];

function interpolateWhoBmifa(ageYears, sex) {
  if (!sex || (sex !== 'male' && sex !== 'female')) return null;
  if (typeof ageYears !== 'number' || ageYears < 5 || ageYears > 19) return null;
  const table = sex === 'male' ? WHO_BMIFA_BOYS : WHO_BMIFA_GIRLS;
  if (ageYears <= table[0][0]) return table[0].slice(1);
  if (ageYears >= table[table.length - 1][0]) return table[table.length - 1].slice(1);
  for (let i = 0; i < table.length - 1; i++) {
    const a = table[i];
    const b = table[i + 1];
    if (ageYears >= a[0] && ageYears <= b[0]) {
      const ratio = (ageYears - a[0]) / (b[0] - a[0]);
      return a.slice(1).map((val, idx) => Number((val + (b[idx + 1] - val) * ratio).toFixed(2)));
    }
  }
  return null;
}

function evaluateBMI({ weightKg, heightCm, ageYears, age, sex }) {
  const w = Number(weightKg);
  const h = Number(heightCm);
  if (!w || !h || w <= 0 || h <= 0) return null;
  const heightM = h / 100;
  const bmi = Number((w / (heightM * heightM)).toFixed(1));
  const resolvedAge = Number(ageYears !== undefined && ageYears !== '' ? ageYears : age);

  if (resolvedAge && resolvedAge > 0 && resolvedAge < 18) {
    const bands = interpolateWhoBmifa(resolvedAge, sex);
    if (!bands) {
      return {
        bmi, mode: 'unclassified_teen', label: 'Nilai BMI (Lengkapi Data WHO)',
        bandText: 'Pilih jenis kelamin biologis dan pastikan usia antara 5–17,9 tahun untuk melihat kurva referensi WHO 2007.',
        referenceName: 'WHO Growth Reference 2007 (5–19 tahun)',
        sourceDetail: 'Data referensi usia/jenis kelamin belum lengkap.',
        sdBands: null, gaugePct: null, colorToken: 'var(--accent-primary)',
      };
    }
    const [m3, m2, m1, med, p1, p2, p3] = bands;
    const gaugePct = Math.max(2, Math.min(98, Math.round(((bmi - m3) / Math.max(1, p3 - m3)) * 100)));
    let zone = '';
    let bandText = '';
    let colorToken = 'var(--accent-primary)';
    if (bmi < m3) {
      zone = 'Di bawah -3 SD (Area Perhatian)';
      bandText = 'Posisi berada di bawah rentang referensi umum usia & jenis kelamin. Tidak ada diagnosis otomatis — diskusikan bersama orang tua/wali dan tenaga kesehatan.';
      colorToken = 'var(--warning)';
    } else if (bmi < m2) {
      zone = 'Rentang -3 SD hingga < -2 SD';
      bandText = 'Sedikit di bawah median usia. Pada masa remaja, pertumbuhan tinggi berubah cepat — fokus pada makanan bergizi seimbang.';
      colorToken = 'var(--warning)';
    } else if (bmi <= p1) {
      zone = 'Rentang Referensi Umum (-2 SD s.d. +1 SD)';
      bandText = 'Nilai berada dalam pita pertumbuhan umum WHO 2007. Pertahankan pola makan seimbang, tidur cukup, dan aktivitas menyenangkan.';
      colorToken = 'var(--success)';
    } else if (bmi <= p2) {
      zone = 'Rentang > +1 SD hingga +2 SD';
      bandText = 'Sedikit di atas median referensi usia. Massa otot & pertumbuhan ikut berpengaruh — utamakan kebiasaan aktif & tidur cukup, bukan diet ketat.';
      colorToken = 'var(--accent-secondary)';
    } else {
      zone = 'Di atas +2 SD (Area Perhatian)';
      bandText = 'Aplikasi ini tidak memberi diagnosis medis. Pertimbangkan berdiskusi santai dengan orang tua/wali dan tenaga kesehatan untuk evaluasi menyeluruh.';
      colorToken = 'var(--warning)';
    }
    return {
      bmi, mode: 'who_5_19', label: zone, bandText,
      referenceName: 'WHO Growth Reference 2007 (5–19 th) & Permenkes RI No. 2 Tahun 2020 (IMT/U)',
      sourceDetail: `Referensi usia ${resolvedAge} th (${sex === 'male' ? 'Laki-laki' : 'Perempuan'}): -2 SD = ${m2}, Median = ${med}, +1 SD = ${p1}, +2 SD = ${p2} kg/m².`,
      sdBands: { m3, m2, m1, med, p1, p2, p3 }, gaugePct, colorToken,
    };
  }

  if (resolvedAge >= 18) {
    const gaugePct = Math.max(2, Math.min(98, Math.round(((bmi - 14) / (36 - 14)) * 100)));
    let label = 'Rentang Berat Badan Sehat';
    let bandText = 'Menurut WHO & CDC untuk dewasa (≥ 18 tahun), kisaran umum berada pada 18,5–24,9 kg/m².';
    let colorToken = 'var(--success)';
    if (bmi < 18.5) {
      label = 'Di bawah 18,5 (Underweight)';
      bandText = 'Di bawah kisaran umum dewasa. Evaluasi asupan gizi seimbang dan konsultasikan dengan tenaga kesehatan bila perlu.';
      colorToken = 'var(--warning)';
    } else if (bmi >= 25 && bmi < 30) {
      label = '25,0–29,9 (Overweight)';
      bandText = 'BMI tidak membedakan massa otot dan lemak — tinjau bersama lingkar pinggang dan kebiasaan aktif harian.';
      colorToken = 'var(--accent-secondary)';
    } else if (bmi >= 30) {
      label = '≥ 30,0 (Area Evaluasi Kesehatan)';
      bandText = 'Disarankan berkonsultasi dengan tenaga kesehatan untuk panduan gaya hidup berkelanjutan yang aman.';
      colorToken = 'var(--warning)';
    }
    return {
      bmi, mode: 'adult_who', label, bandText,
      referenceName: 'WHO & CDC Adult BMI Categories (Usia ≥ 18 th)',
      sourceDetail: 'Batas umum dewasa: <18,5 | 18,5–24,9 | 25,0–29,9 | ≥30,0 kg/m².',
      sdBands: null, gaugePct, colorToken,
    };
  }

  return {
    bmi, mode: 'unclassified', label: 'Nilai BMI (Usia Belum Diisi)',
    bandText: 'Masukkan usia (dan jenis kelamin biologis bila <18 th) agar sistem menggunakan standar referensi yang tepat.',
    referenceName: 'WHO Reference', sourceDetail: 'Tidak memakai batas dewasa tanpa informasi usia.',
    sdBands: null, gaugePct: null, colorToken: 'var(--accent-primary)',
  };
}

// ============================================================================
// 3. PROGRESSION CONFIG & 10-RANK RPG LADDER
// ============================================================================
const PROGRESSION_CONFIG = {
  expBase: 100,
  expStep: 50,
  getExpForNextLevel(level) {
    return this.expBase + (Math.max(1, level) - 1) * this.expStep;
  },
  getLevelFromExp(totalExp) {
    let level = 1;
    let remaining = Math.max(0, Number(totalExp) || 0);
    while (remaining >= this.getExpForNextLevel(level)) {
      remaining -= this.getExpForNextLevel(level);
      level += 1;
      if (level >= 100) break;
    }
    const expToNext = this.getExpForNextLevel(level);
    return {
      level,
      currentLevelExp: remaining,
      expToNext,
      progressPct: Math.min(100, Math.round((remaining / expToNext) * 100)),
    };
  },
  ranks: [
    { id: 'F', name: 'F Rank', minLevel: 1, color: '#94A3B8', rim: '#64748B', desc: 'Awal kebangkitan setiap atlet MRA GYM.' },
    { id: 'E', name: 'E Rank', minLevel: 3, color: '#B48A64', rim: '#7C5331', desc: 'Mulai membangun rutinitas latihan aman.' },
    { id: 'D', name: 'D Rank', minLevel: 6, color: '#38BDF8', rim: '#0284C7', desc: 'Teknik dasar semakin stabil & terkontrol.' },
    { id: 'C', name: 'C Rank', minLevel: 10, color: '#00D4FF', rim: '#2563EB', desc: 'Konsistensi mingguan mulai terbentuk kuat.' },
    { id: 'B', name: 'B Rank', minLevel: 16, color: '#818CF8', rim: '#4F46E5', desc: 'Disiplin latihan & pemulihan terjaga baik.' },
    { id: 'A', name: 'A Rank', minLevel: 24, color: '#A855F7', rim: '#7E22CE', desc: 'Veteran kebugaran yang adaptif & seimbang.' },
    { id: 'S', name: 'S Rank', minLevel: 35, color: '#F59E0B', rim: '#B45309', desc: 'Elit konsistensi jangka panjang.' },
    { id: 'SS', name: 'SS Rank', minLevel: 48, color: '#FB7185', rim: '#BE123C', desc: 'Kekuatan, daya tahan, & mobilitas selaras.' },
    { id: 'SSS', name: 'SSS Rank', minLevel: 62, color: '#E879F9', rim: '#9333EA', desc: 'Legenda disiplin di atas batas kebiasaan.' },
    { id: 'SM', name: 'Shadow Monarch', minLevel: 75, color: '#38BDF8', rim: '#A855F7', desc: 'Gelar puncak penguasaan diri & hidup sehat.' },
  ],
  getRank(level) {
    let current = this.ranks[0];
    for (const r of this.ranks) {
      if (level >= r.minLevel) current = r;
    }
    return current;
  },
  categoryAttributeMap: {
    Chest: { Strength: 2, Discipline: 1 },
    Back: { Strength: 2, Mobility: 1 },
    Shoulder: { Strength: 1, Mobility: 1, Discipline: 1 },
    Arms: { Strength: 1, Discipline: 1 },
    Legs: { Strength: 2, Endurance: 1 },
    Core: { Strength: 1, Discipline: 2 },
    Cardio: { Endurance: 2, Agility: 2 },
    Mobility: { Mobility: 3, Discipline: 1 },
  },
  workoutBaseExp: 50,
  expPerCompletedSet: 8,
  maxWorkoutExp: 200,
};

const getAttributeMeta = (theme) => {
  const t = theme.tokens;
  return {
    Strength: { label: 'Strength', color: t['--chart-primary'], icon: Dumbbell, desc: 'Kemampuan otot menghasilkan tenaga terkontrol dan stabilitas gerak.' },
    Endurance: { label: 'Endurance', color: t['--chart-tertiary'], icon: Heart, desc: 'Daya tahan kardiorespirasi dan menjaga ritme latihan.' },
    Agility: { label: 'Agility', color: t['--chart-secondary'], icon: Wind, desc: 'Kelincahan, koordinasi gerak, dan keseimbangan tubuh.' },
    Mobility: { label: 'Mobility', color: t['--chart-quaternary'], icon: Activity, desc: 'Fleksibilitas sendi, pemulihan aktif, dan rentang gerak.' },
    Discipline: { label: 'Discipline', color: t['--chart-fifth'], icon: Shield, desc: 'Konsistensi jadwal, kepatuhan teknik aman, dan istirahat cukup.' },
  };
};

// ============================================================================
// 4. AUDITED 160 UNIQUE WORKOUT LIBRARY + KETERANGAN DETAIL ("APA ITU?")
// ============================================================================
const EXERCISE_CATALOG_RAW = {
  Chest: [
    ['Barbell Bench Press', 'Pectoralis Major', 'Triceps, Anterior Deltoid', 'Barbell', 'Intermediate', 'Strength', 'gym', 'bench_press', '3 set × 8–10 rep', 90],
    ['Incline Barbell Bench Press', 'Upper Pectoralis', 'Triceps, Anterior Deltoid', 'Barbell', 'Intermediate', 'Strength', 'gym', 'incline_press', '3 set × 8–10 rep', 90],
    ['Decline Barbell Bench Press', 'Lower Pectoralis', 'Triceps', 'Barbell', 'Intermediate', 'Strength', 'gym', 'decline_press', '3 set × 8–10 rep', 90],
    ['Dumbbell Bench Press', 'Pectoralis Major', 'Triceps, Stabilizer', 'Dumbbell', 'Beginner', 'Strength', 'both', 'bench_press', '3 set × 10–12 rep', 75],
    ['Incline Dumbbell Press', 'Upper Pectoralis', 'Anterior Deltoid, Triceps', 'Dumbbell', 'Beginner', 'Strength', 'both', 'incline_press', '3 set × 10–12 rep', 75],
    ['Decline Dumbbell Press', 'Lower Pectoralis', 'Triceps', 'Dumbbell', 'Intermediate', 'Strength', 'gym', 'decline_press', '3 set × 10–12 rep', 75],
    ['Dumbbell Chest Fly', 'Pectoralis Major', 'Anterior Deltoid', 'Dumbbell', 'Beginner', 'Hypertrophy', 'both', 'fly', '3 set × 12–15 rep', 60],
    ['Incline Dumbbell Fly', 'Upper Pectoralis', 'Anterior Deltoid', 'Dumbbell', 'Intermediate', 'Hypertrophy', 'both', 'fly', '3 set × 12–15 rep', 60],
    ['Cable Chest Fly', 'Pectoralis Major', 'Anterior Deltoid', 'Cable', 'Beginner', 'Hypertrophy', 'gym', 'cable_fly', '3 set × 12–15 rep', 60],
    ['Low-to-High Cable Fly', 'Upper Pectoralis', 'Anterior Deltoid', 'Cable', 'Beginner', 'Hypertrophy', 'gym', 'cable_fly', '3 set × 12–15 rep', 60],
    ['High-to-Low Cable Fly', 'Lower Pectoralis', 'Anterior Deltoid', 'Cable', 'Beginner', 'Hypertrophy', 'gym', 'cable_fly', '3 set × 12–15 rep', 60],
    ['Push-Up', 'Pectoralis Major', 'Triceps, Core', 'Bodyweight', 'Beginner', 'Strength', 'home', 'pushup', '3 set × 8–12 rep', 60],
    ['Incline Push-Up', 'Lower Pectoralis', 'Triceps, Core', 'Bodyweight', 'Beginner', 'Strength', 'home', 'incline_pushup', '3 set × 10–15 rep', 60],
    ['Decline Push-Up', 'Upper Pectoralis', 'Triceps, Shoulder', 'Bodyweight', 'Intermediate', 'Strength', 'home', 'decline_pushup', '3 set × 8–12 rep', 75],
    ['Diamond Push-Up', 'Inner Chest, Triceps', 'Anterior Deltoid, Core', 'Bodyweight', 'Intermediate', 'Strength', 'home', 'diamond_pushup', '3 set × 8–10 rep', 75],
    ['Wide-Grip Push-Up', 'Outer Pectoralis', 'Anterior Deltoid, Core', 'Bodyweight', 'Beginner', 'Endurance', 'home', 'pushup', '3 set × 10–14 rep', 60],
    ['Chest Press Machine', 'Pectoralis Major', 'Triceps, Anterior Deltoid', 'Machine', 'Beginner', 'Strength', 'gym', 'bench_press', '3 set × 10–12 rep', 60],
    ['Pec Deck Machine Fly', 'Pectoralis Major', 'Anterior Deltoid', 'Machine', 'Beginner', 'Hypertrophy', 'gym', 'cable_fly', '3 set × 12–15 rep', 60],
    ['Dumbbell Squeeze Press', 'Inner Pectoralis', 'Triceps, Stabilizer', 'Dumbbell', 'Beginner', 'Hypertrophy', 'both', 'bench_press', '3 set × 10–12 rep', 60],
    ['Resistance Band Chest Press', 'Pectoralis Major', 'Triceps, Core', 'Band', 'Beginner', 'Endurance', 'home', 'bench_press', '3 set × 12–15 rep', 60],
  ],
  Back: [
    ['Lat Pulldown', 'Latissimus Dorsi', 'Biceps, Rhomboids', 'Cable', 'Beginner', 'Strength', 'gym', 'pulldown', '3 set × 10–12 rep', 75],
    ['Wide-Grip Lat Pulldown', 'Outer Lats', 'Biceps, Teres Major', 'Cable', 'Intermediate', 'Strength', 'gym', 'pulldown', '3 set × 10–12 rep', 75],
    ['Close-Grip Lat Pulldown', 'Lower Lats', 'Biceps, Mid Back', 'Cable', 'Beginner', 'Strength', 'gym', 'pulldown', '3 set × 10–12 rep', 75],
    ['Seated Cable Row', 'Rhomboids, Mid Back', 'Lats, Biceps', 'Cable', 'Beginner', 'Strength', 'gym', 'row', '3 set × 10–12 rep', 75],
    ['Chest-Supported Machine Row', 'Mid Back, Lats', 'Rear Deltoid, Biceps', 'Machine', 'Beginner', 'Strength', 'gym', 'row', '3 set × 10–12 rep', 60],
    ['One-Arm Dumbbell Row', 'Latissimus Dorsi', 'Biceps, Core', 'Dumbbell', 'Beginner', 'Strength', 'both', 'row', '3 set × 10 rep/sisi', 60],
    ['Bent-Over Dumbbell Row', 'Mid Back, Lats', 'Erector Spinae, Biceps', 'Dumbbell', 'Intermediate', 'Strength', 'both', 'row', '3 set × 10–12 rep', 75],
    ['Barbell Bent-Over Row', 'Mid Back, Lats', 'Lower Back, Biceps', 'Barbell', 'Advanced', 'Strength', 'gym', 'row', '3 set × 8–10 rep', 90],
    ['Assisted Pull-Up', 'Latissimus Dorsi', 'Biceps, Core', 'Machine', 'Beginner', 'Strength', 'gym', 'pullup', '3 set × 8–10 rep', 75],
    ['Pull-Up', 'Latissimus Dorsi', 'Biceps, Core', 'Bodyweight', 'Advanced', 'Strength', 'both', 'pullup', '3 set × 5–8 rep', 90],
    ['Chin-Up', 'Lats, Biceps', 'Forearms, Core', 'Bodyweight', 'Intermediate', 'Strength', 'both', 'pullup', '3 set × 6–10 rep', 90],
    ['Straight-Arm Cable Pulldown', 'Latissimus Dorsi', 'Core, Triceps Long Head', 'Cable', 'Beginner', 'Hypertrophy', 'gym', 'pulldown', '3 set × 12–15 rep', 60],
    ['Reverse-Grip Cable Row', 'Lower Lats', 'Biceps, Mid Back', 'Cable', 'Beginner', 'Strength', 'gym', 'row', '3 set × 10–12 rep', 60],
    ['Machine High Row', 'Upper Back, Lats', 'Rear Deltoid, Biceps', 'Machine', 'Beginner', 'Strength', 'gym', 'row', '3 set × 10–12 rep', 60],
    ['Back Extension', 'Erector Spinae', 'Glutes, Hamstrings', 'Bodyweight', 'Beginner', 'Endurance', 'both', 'back_ext', '3 set × 12–15 rep', 60],
    ['Superman Hold', 'Lower & Upper Back', 'Glutes, Rear Deltoid', 'Bodyweight', 'Beginner', 'Endurance', 'home', 'back_ext', '3 set × 20–30 detik', 45],
    ['Inverted Body Row', 'Mid Back, Rhomboids', 'Biceps, Core', 'Bodyweight', 'Intermediate', 'Strength', 'home', 'row', '3 set × 8–12 rep', 60],
    ['T-Bar Row', 'Mid Back, Thickness', 'Lats, Rear Deltoid', 'Machine', 'Intermediate', 'Strength', 'gym', 'row', '3 set × 8–10 rep', 90],
    ['Resistance Band Seated Row', 'Rhomboids, Lats', 'Biceps, Postural Back', 'Band', 'Beginner', 'Endurance', 'home', 'row', '3 set × 12–15 rep', 45],
    ['Scapular Pull-Up', 'Lower Traps, Scapula', 'Lats, Forearms', 'Bodyweight', 'Beginner', 'Mobility', 'both', 'pullup', '3 set × 8–10 rep', 45],
  ],
  Shoulder: [
    ['Seated Dumbbell Shoulder Press', 'Anterior Deltoid', 'Lateral Deltoid, Triceps', 'Dumbbell', 'Beginner', 'Strength', 'both', 'overhead_press', '3 set × 10–12 rep', 75],
    ['Standing Dumbbell Shoulder Press', 'Anterior Deltoid', 'Core, Triceps', 'Dumbbell', 'Intermediate', 'Strength', 'both', 'overhead_press', '3 set × 10 rep', 75],
    ['Overhead Barbell Press', 'Anterior & Lateral Deltoid', 'Triceps, Core', 'Barbell', 'Advanced', 'Strength', 'gym', 'overhead_press', '3 set × 6–8 rep', 90],
    ['Machine Shoulder Press', 'Anterior Deltoid', 'Triceps', 'Machine', 'Beginner', 'Strength', 'gym', 'overhead_press', '3 set × 10–12 rep', 60],
    ['Arnold Press', 'All Deltoid Heads', 'Triceps', 'Dumbbell', 'Intermediate', 'Hypertrophy', 'both', 'overhead_press', '3 set × 10–12 rep', 75],
    ['Dumbbell Lateral Raise', 'Lateral Deltoid', 'Upper Traps', 'Dumbbell', 'Beginner', 'Hypertrophy', 'both', 'lateral_raise', '3 set × 12–15 rep', 45],
    ['Cable Lateral Raise', 'Lateral Deltoid', 'Upper Traps', 'Cable', 'Beginner', 'Hypertrophy', 'gym', 'lateral_raise', '3 set × 12–15 rep/sisi', 45],
    ['Machine Lateral Raise', 'Lateral Deltoid', 'Upper Traps', 'Machine', 'Beginner', 'Hypertrophy', 'gym', 'lateral_raise', '3 set × 12–15 rep', 45],
    ['Front Dumbbell Raise', 'Anterior Deltoid', 'Upper Chest', 'Dumbbell', 'Beginner', 'Hypertrophy', 'both', 'front_raise', '3 set × 12 rep', 45],
    ['Cable Front Raise', 'Anterior Deltoid', 'Core', 'Cable', 'Beginner', 'Hypertrophy', 'gym', 'front_raise', '3 set × 12 rep', 45],
    ['Reverse Dumbbell Fly', 'Posterior Deltoid', 'Rhomboids', 'Dumbbell', 'Beginner', 'Hypertrophy', 'both', 'rear_delt', '3 set × 12–15 rep', 45],
    ['Reverse Pec Deck', 'Posterior Deltoid', 'Mid Traps', 'Machine', 'Beginner', 'Hypertrophy', 'gym', 'rear_delt', '3 set × 12–15 rep', 45],
    ['Face Pull', 'Posterior Deltoid', 'Rotator Cuff, Traps', 'Cable', 'Beginner', 'Mobility', 'gym', 'rear_delt', '3 set × 12–15 rep', 60],
    ['Cable Rear Delt Fly', 'Posterior Deltoid', 'Rhomboids', 'Cable', 'Intermediate', 'Hypertrophy', 'gym', 'rear_delt', '3 set × 12–15 rep', 45],
    ['Landmine Press', 'Anterior Deltoid', 'Upper Chest, Core', 'Barbell', 'Intermediate', 'Strength', 'gym', 'overhead_press', '3 set × 10 rep/sisi', 60],
    ['Dumbbell Shrug', 'Upper Trapezius', 'Forearms', 'Dumbbell', 'Beginner', 'Strength', 'both', 'shrug', '3 set × 12–15 rep', 60],
    ['Resistance Band Pull-Apart', 'Posterior Deltoid', 'Rhomboids, Scapula', 'Band', 'Beginner', 'Mobility', 'home', 'rear_delt', '3 set × 15 rep', 30],
    ['Pike Push-Up', 'Anterior Deltoid', 'Triceps, Upper Chest', 'Bodyweight', 'Intermediate', 'Strength', 'home', 'decline_pushup', '3 set × 6–10 rep', 75],
    ['Leaning Lateral Raise', 'Lateral Deltoid', 'Forearms, Core', 'Dumbbell', 'Intermediate', 'Hypertrophy', 'both', 'lateral_raise', '3 set × 12 rep/sisi', 45],
    ['Y-T-W Scapular Raise', 'Rotator Cuff & Lower Traps', 'Rear Deltoid', 'Bodyweight', 'Beginner', 'Mobility', 'home', 'rear_delt', '2 set × 8 rep/huruf', 45],
  ],
  Arms: [
    ['Dumbbell Biceps Curl', 'Biceps Brachii', 'Brachialis', 'Dumbbell', 'Beginner', 'Hypertrophy', 'both', 'curl', '3 set × 10–12 rep', 60],
    ['Alternating Dumbbell Curl', 'Biceps Brachii', 'Forearms', 'Dumbbell', 'Beginner', 'Hypertrophy', 'both', 'curl', '3 set × 10 rep/sisi', 60],
    ['Hammer Curl', 'Brachioradialis, Brachialis', 'Biceps', 'Dumbbell', 'Beginner', 'Hypertrophy', 'both', 'curl', '3 set × 10–12 rep', 60],
    ['Incline Dumbbell Curl', 'Biceps Long Head', 'Forearms', 'Dumbbell', 'Intermediate', 'Hypertrophy', 'both', 'curl', '3 set × 10–12 rep', 60],
    ['Concentration Curl', 'Biceps Short Head', 'Brachialis', 'Dumbbell', 'Beginner', 'Hypertrophy', 'both', 'curl', '3 set × 10–12 rep/sisi', 45],
    ['Preacher Curl Machine', 'Biceps Brachii', 'Brachialis', 'Machine', 'Beginner', 'Hypertrophy', 'gym', 'curl', '3 set × 10–12 rep', 60],
    ['EZ-Bar Curl', 'Biceps Brachii', 'Brachialis, Forearms', 'Barbell', 'Beginner', 'Strength', 'gym', 'curl', '3 set × 10–12 rep', 60],
    ['Cable Biceps Curl', 'Biceps Brachii', 'Forearms', 'Cable', 'Beginner', 'Hypertrophy', 'gym', 'curl', '3 set × 12–15 rep', 45],
    ['Reverse EZ-Bar Curl', 'Brachioradialis, Forearms', 'Biceps', 'Barbell', 'Intermediate', 'Strength', 'gym', 'curl', '3 set × 12 rep', 45],
    ['Zottman Curl', 'Biceps & Forearms', 'Brachioradialis', 'Dumbbell', 'Intermediate', 'Hypertrophy', 'both', 'curl', '3 set × 10 rep', 60],
    ['Triceps Rope Pushdown', 'Triceps Lateral Head', 'Forearms', 'Cable', 'Beginner', 'Hypertrophy', 'gym', 'tricep_pushdown', '3 set × 12–15 rep', 45],
    ['Straight-Bar Triceps Pushdown', 'Triceps Brachii', 'Forearms', 'Cable', 'Beginner', 'Strength', 'gym', 'tricep_pushdown', '3 set × 10–12 rep', 60],
    ['Overhead Cable Triceps Extension', 'Triceps Long Head', 'Core', 'Cable', 'Intermediate', 'Hypertrophy', 'gym', 'tricep_overhead', '3 set × 12 rep', 60],
    ['Dumbbell Overhead Triceps Extension', 'Triceps Long Head', 'Core', 'Dumbbell', 'Beginner', 'Hypertrophy', 'both', 'tricep_overhead', '3 set × 10–12 rep', 60],
    ['Lying Dumbbell Skull Crusher', 'Triceps Brachii', 'Anterior Deltoid', 'Dumbbell', 'Intermediate', 'Strength', 'both', 'tricep_overhead', '3 set × 10–12 rep', 60],
    ['Triceps Kickback', 'Triceps Brachii', 'Rear Deltoid', 'Dumbbell', 'Beginner', 'Hypertrophy', 'both', 'kickback', '3 set × 12 rep/sisi', 45],
    ['Close-Grip Push-Up', 'Triceps Brachii', 'Chest, Core', 'Bodyweight', 'Intermediate', 'Strength', 'home', 'diamond_pushup', '3 set × 8–12 rep', 60],
    ['Bench Triceps Dip', 'Triceps Brachii', 'Anterior Deltoid', 'Bodyweight', 'Beginner', 'Strength', 'home', 'dip', '3 set × 10–12 rep', 60],
    ['Assisted Triceps Dip', 'Triceps Brachii', 'Lower Chest, Shoulder', 'Machine', 'Beginner', 'Strength', 'gym', 'dip', '3 set × 8–12 rep', 60],
    ['Wrist Curl & Extension', 'Forearm Flexors & Extensors', 'Grip', 'Dumbbell', 'Beginner', 'Endurance', 'both', 'curl', '2 set × 15 rep', 45],
  ],
  Legs: [
    ['Bodyweight Squat', 'Quadriceps, Glutes', 'Core, Hamstrings', 'Bodyweight', 'Beginner', 'Strength', 'home', 'squat', '3 set × 12–15 rep', 60],
    ['Goblet Squat', 'Quadriceps, Glutes', 'Core, Upper Back', 'Dumbbell', 'Beginner', 'Strength', 'both', 'squat', '3 set × 10–12 rep', 75],
    ['Barbell Back Squat', 'Quadriceps, Glutes', 'Hamstrings, Core', 'Barbell', 'Advanced', 'Strength', 'gym', 'squat', '3 set × 6–8 rep', 90],
    ['Barbell Front Squat', 'Quadriceps', 'Core, Upper Back', 'Barbell', 'Advanced', 'Strength', 'gym', 'squat', '3 set × 6–8 rep', 90],
    ['Bulgarian Split Squat', 'Quadriceps, Glutes', 'Hamstrings, Balance', 'Dumbbell', 'Intermediate', 'Strength', 'both', 'lunge', '3 set × 8–10 rep/sisi', 75],
    ['Sumo Dumbbell Squat', 'Inner Thighs, Glutes', 'Quadriceps, Core', 'Dumbbell', 'Beginner', 'Strength', 'both', 'squat', '3 set × 10–12 rep', 60],
    ['Wall Sit', 'Quadriceps', 'Glutes, Core', 'Bodyweight', 'Beginner', 'Endurance', 'home', 'squat', '3 set × 30–45 detik', 60],
    ['Leg Press Machine', 'Quadriceps, Glutes', 'Hamstrings', 'Machine', 'Beginner', 'Strength', 'gym', 'leg_press', '3 set × 10–12 rep', 75],
    ['Leg Extension Machine', 'Quadriceps', 'Stabilizer Lutut', 'Machine', 'Beginner', 'Hypertrophy', 'gym', 'leg_ext', '3 set × 12–15 rep', 60],
    ['Seated Leg Curl', 'Hamstrings', 'Calves', 'Machine', 'Beginner', 'Hypertrophy', 'gym', 'leg_curl', '3 set × 12–15 rep', 60],
    ['Lying Leg Curl', 'Hamstrings', 'Glutes', 'Machine', 'Beginner', 'Hypertrophy', 'gym', 'leg_curl', '3 set × 12 rep', 60],
    ['Romanian Deadlift', 'Hamstrings, Glutes', 'Lower Back, Forearms', 'Barbell', 'Intermediate', 'Strength', 'gym', 'rdl', '3 set × 8–10 rep', 90],
    ['Single-Leg Romanian Deadlift', 'Hamstrings, Glutes', 'Core, Balance', 'Dumbbell', 'Intermediate', 'Mobility', 'both', 'rdl', '3 set × 8 rep/sisi', 60],
    ['Dumbbell Walking Lunges', 'Quadriceps, Glutes', 'Core, Calves', 'Dumbbell', 'Intermediate', 'Strength', 'both', 'lunge', '3 set × 10 langkah/sisi', 75],
    ['Reverse Lunges', 'Glutes, Quadriceps', 'Hamstrings, Balance', 'Bodyweight', 'Beginner', 'Strength', 'home', 'lunge', '3 set × 10 rep/sisi', 60],
    ['Lateral Side Lunge', 'Adductors, Glutes', 'Quadriceps, Hip Mobility', 'Bodyweight', 'Beginner', 'Mobility', 'home', 'lunge', '3 set × 8 rep/sisi', 60],
    ['Step-Up', 'Quadriceps, Glutes', 'Calves, Balance', 'Bodyweight', 'Beginner', 'Endurance', 'home', 'lunge', '3 set × 10 rep/sisi', 60],
    ['Glute Bridge', 'Glutes', 'Hamstrings, Core', 'Bodyweight', 'Beginner', 'Strength', 'home', 'glute_bridge', '3 set × 12–15 rep', 45],
    ['Standing Calf Raise', 'Gastrocnemius', 'Soleus', 'Bodyweight', 'Beginner', 'Endurance', 'home', 'calf_raise', '3 set × 15–20 rep', 45],
    ['Seated Calf Raise', 'Soleus', 'Gastrocnemius', 'Machine', 'Beginner', 'Hypertrophy', 'gym', 'calf_raise', '3 set × 12–15 rep', 45],
  ],
  Core: [
    ['Forearm Plank', 'Transverse Abdominis', 'Shoulders, Glutes', 'Bodyweight', 'Beginner', 'Core', 'home', 'plank', '3 set × 30–45 detik', 45],
    ['Side Plank', 'Obliques', 'Glute Medius, Shoulder', 'Bodyweight', 'Beginner', 'Core', 'home', 'side_plank', '3 set × 25–35 detik/sisi', 45],
    ['Plank Shoulder Tap', 'Anti-Rotation Core', 'Shoulders, Glutes', 'Bodyweight', 'Intermediate', 'Core', 'home', 'plank', '3 set × 16 tap', 45],
    ['Dead Bug', 'Deep Core', 'Hip Flexors', 'Bodyweight', 'Beginner', 'Core', 'home', 'dead_bug', '3 set × 8–10 rep/sisi', 45],
    ['Bird Dog', 'Erector Spinae, Core', 'Glutes, Shoulder', 'Bodyweight', 'Beginner', 'Core', 'home', 'bird_dog', '3 set × 8–10 rep/sisi', 45],
    ['Crunch', 'Rectus Abdominis', 'Stabilizer Leher', 'Bodyweight', 'Beginner', 'Core', 'home', 'crunch', '3 set × 12–15 rep', 45],
    ['Reverse Crunch', 'Lower Abs', 'Hip Flexors', 'Bodyweight', 'Beginner', 'Core', 'home', 'leg_raise', '3 set × 12 rep', 45],
    ['Bicycle Crunch', 'Obliques, Rectus Abdominis', 'Hip Flexors', 'Bodyweight', 'Intermediate', 'Core', 'home', 'crunch', '3 set × 14–16 rep', 45],
    ['Heel Touch', 'Obliques', 'Rectus Abdominis', 'Bodyweight', 'Beginner', 'Core', 'home', 'crunch', '3 set × 16–20 sentuhan', 45],
    ['Mountain Climber', 'Core, Hip Flexors', 'Shoulders, Cardio', 'Bodyweight', 'Intermediate', 'Cardio', 'home', 'mountain_climber', '3 set × 30 detik', 60],
    ['Lying Leg Raise', 'Lower Abs', 'Hip Flexors', 'Bodyweight', 'Intermediate', 'Core', 'home', 'leg_raise', '3 set × 10–12 rep', 60],
    ['Bent-Knee Leg Raise', 'Lower Abs', 'Hip Flexors', 'Bodyweight', 'Beginner', 'Core', 'home', 'leg_raise', '3 set × 12 rep', 45],
    ['Hanging Knee Raise', 'Lower Abs', 'Grip, Hip Flexors', 'Bodyweight', 'Intermediate', 'Core', 'gym', 'pullup', '3 set × 8–12 rep', 60],
    ['Russian Twist', 'Obliques', 'Rectus Abdominis', 'Bodyweight', 'Intermediate', 'Core', 'home', 'twist', '3 set × 16 putaran', 45],
    ['Pallof Press', 'Anti-Rotation Core', 'Obliques, Shoulder', 'Cable', 'Beginner', 'Core', 'gym', 'pallof', '3 set × 10 rep/sisi', 45],
    ['Stability Ball Crunch', 'Rectus Abdominis', 'Core Stabilizers', 'Ball', 'Beginner', 'Core', 'gym', 'crunch', '3 set × 12–15 rep', 45],
    ['Hollow Body Hold', 'Full Anterior Core', 'Hip Flexors', 'Bodyweight', 'Advanced', 'Core', 'home', 'dead_bug', '3 set × 20–30 detik', 60],
    ['Ab Wheel Rollout (Kneeling)', 'Full Core', 'Lats, Shoulders', 'Wheel', 'Advanced', 'Core', 'both', 'plank', '3 set × 6–10 rep', 75],
    ['Flutter Kicks', 'Lower Abs', 'Hip Flexors, Quads', 'Bodyweight', 'Intermediate', 'Core', 'home', 'leg_raise', '3 set × 25–30 detik', 45],
    ['Bear Crawl Hold', 'Deep Core, Shoulders', 'Quadriceps, Stabilizer', 'Bodyweight', 'Beginner', 'Core', 'home', 'bird_dog', '3 set × 25 detik', 45],
  ],
  Cardio: [
    ['Casual Walking', 'Cardiorespiratory', 'Legs, Core', 'Bodyweight', 'Beginner', 'Cardio', 'home', 'walk_jog', '20–30 menit santai', 0],
    ['Brisk Walking', 'Cardiorespiratory', 'Legs, Glutes', 'Bodyweight', 'Beginner', 'Cardio', 'home', 'walk_jog', '15–25 menit', 0],
    ['Incline Treadmill Walking', 'Cardiorespiratory', 'Glutes, Calves', 'Machine', 'Beginner', 'Cardio', 'gym', 'walk_jog', '15–20 menit', 0],
    ['Light Jogging', 'Cardiorespiratory', 'Calves, Quads', 'Bodyweight', 'Beginner', 'Cardio', 'home', 'walk_jog', '10–20 menit', 0],
    ['Steady-State Jogging', 'Cardiorespiratory', 'Full Legs, Core', 'Bodyweight', 'Intermediate', 'Cardio', 'home', 'walk_jog', '20–30 menit', 0],
    ['Interval Walk-Jog', 'Cardiorespiratory', 'Legs, Endurance', 'Bodyweight', 'Beginner', 'Cardio', 'home', 'walk_jog', '5× (2m jalan / 1m jog)', 60],
    ['Stationary Cycling', 'Cardiorespiratory', 'Quadriceps, Glutes', 'Machine', 'Beginner', 'Cardio', 'gym', 'cycling', '15–25 menit', 0],
    ['Outdoor Cycling', 'Cardiorespiratory', 'Legs, Core', 'Bike', 'Beginner', 'Cardio', 'home', 'cycling', '20–35 menit', 0],
    ['Elliptical Trainer', 'Cardiorespiratory', 'Full Body', 'Machine', 'Beginner', 'Cardio', 'gym', 'walk_jog', '15–20 menit', 0],
    ['Rowing Machine Cardio', 'Cardiorespiratory', 'Back, Legs, Core', 'Machine', 'Intermediate', 'Cardio', 'gym', 'row', '10–15 menit', 60],
    ['Swimming Laps', 'Cardiorespiratory', 'Full Body', 'Pool', 'Intermediate', 'Cardio', 'gym', 'swim', '15–25 menit', 60],
    ['Low-Impact Step Touch', 'Cardiorespiratory', 'Glutes, Calves', 'Bodyweight', 'Beginner', 'Cardio', 'home', 'step', '3 set × 2 menit', 45],
    ['Dance Cardio', 'Cardiorespiratory', 'Coordination, Legs', 'Bodyweight', 'Beginner', 'Cardio', 'home', 'step', '15–20 menit', 0],
    ['Marching in Place', 'Cardiorespiratory', 'Hip Flexors, Legs', 'Bodyweight', 'Beginner', 'Cardio', 'home', 'step', '3 set × 2 menit', 30],
    ['Shadow Boxing', 'Cardiorespiratory', 'Shoulders, Core', 'Bodyweight', 'Beginner', 'Cardio', 'home', 'boxing', '3 set × 90 detik', 45],
    ['Stair Climbing', 'Cardiorespiratory', 'Glutes, Calves', 'Bodyweight', 'Intermediate', 'Cardio', 'home', 'step', '3 set × 3 menit', 60],
    ['Low-Impact Aerobic Flow', 'Cardiorespiratory', 'Full Body', 'Bodyweight', 'Beginner', 'Cardio', 'home', 'step', '15 menit kontinu', 0],
    ['Jumping Jacks', 'Cardiorespiratory', 'Shoulders, Calves', 'Bodyweight', 'Beginner', 'Cardio', 'home', 'jump_jack', '3 set × 30–45 detik', 45],
    ['High-Knee March', 'Cardiorespiratory', 'Hip Flexors, Core', 'Bodyweight', 'Beginner', 'Cardio', 'home', 'step', '3 set × 45 detik', 30],
    ['Jump Rope (Basic Bounce)', 'Cardiorespiratory', 'Calves, Forearms', 'Rope', 'Intermediate', 'Cardio', 'home', 'jump_rope', '4 set × 45 detik', 45],
  ],
  Mobility: [
    ['Cat-Cow Stretch', 'Thoracic & Lumbar Spine', 'Core, Neck', 'Bodyweight', 'Beginner', 'Flexibility', 'home', 'cat_cow', '2 set × 10 rep', 30],
    ["Child's Pose", 'Lower Back, Lats', 'Hips, Shoulders', 'Bodyweight', 'Beginner', 'Active Recovery', 'home', 'child_pose', '2 set × 45 detik', 15],
    ['Thoracic Spine Rotation', 'Upper Back', 'Shoulders, Obliques', 'Bodyweight', 'Beginner', 'Mobility', 'home', 'thoracic_rot', '2 set × 8 rep/sisi', 30],
    ['Open Book Stretch', 'Thoracic Spine, Chest', 'Shoulders', 'Bodyweight', 'Beginner', 'Flexibility', 'home', 'thoracic_rot', '2 set × 8 rep/sisi', 30],
    ['Wall Slides', 'Scapula, Shoulders', 'Upper Back', 'Bodyweight', 'Beginner', 'Mobility', 'home', 'wall_slide', '2 set × 10 rep', 30],
    ['Shoulder Circles', 'Rotator Cuff, Deltoid', 'Upper Traps', 'Bodyweight', 'Beginner', 'Active Recovery', 'home', 'shoulder_circle', '2 set × 15 putaran', 15],
    ['Arm Cross-Body Stretch', 'Posterior Deltoid', 'Upper Back', 'Bodyweight', 'Beginner', 'Flexibility', 'home', 'shoulder_circle', '2 set × 30 detik/sisi', 15],
    ['Doorway Chest Stretch', 'Pectoralis Major', 'Anterior Deltoid', 'Bodyweight', 'Beginner', 'Flexibility', 'home', 'wall_slide', '2 set × 30 detik', 15],
    ['Overhead Triceps Stretch', 'Triceps, Lats', 'Shoulder Capsule', 'Bodyweight', 'Beginner', 'Flexibility', 'home', 'shoulder_circle', '2 set × 30 detik/sisi', 15],
    ['Wrist & Forearm Flexor Stretch', 'Forearms, Wrists', 'Grip Relief', 'Bodyweight', 'Beginner', 'Active Recovery', 'home', 'wall_slide', '2 set × 25 detik/sisi', 15],
    ['Kneeling Hip Flexor Stretch', 'Iliopsoas, Quads', 'Core', 'Bodyweight', 'Beginner', 'Flexibility', 'home', 'hip_stretch', '2 set × 35 detik/sisi', 20],
    ['90/90 Hip Rotation', 'Hip Rotators', 'Glutes, Groin', 'Bodyweight', 'Beginner', 'Mobility', 'home', 'hip_stretch', '2 set × 6 rep/sisi', 30],
    ['Butterfly Groin Stretch', 'Adductors, Hips', 'Lower Back', 'Bodyweight', 'Beginner', 'Flexibility', 'home', 'hip_stretch', '2 set × 40 detik', 20],
    ["World's Greatest Stretch", 'Hips, Thoracic Spine', 'Hamstrings, Shoulders', 'Bodyweight', 'Intermediate', 'Mobility', 'home', 'hip_stretch', '2 set × 5 rep/sisi', 30],
    ['Deep Squat Mobility Hold', 'Ankles, Hips, Adductors', 'Lower Back', 'Bodyweight', 'Intermediate', 'Mobility', 'home', 'squat', '2 set × 30 detik', 30],
    ['Ankle Mobility Rocks', 'Ankle Joint, Soleus', 'Calves', 'Bodyweight', 'Beginner', 'Mobility', 'home', 'ankle_rock', '2 set × 10 rep/kaki', 20],
    ['Standing Hamstring Stretch', 'Hamstrings', 'Lower Back', 'Bodyweight', 'Beginner', 'Flexibility', 'home', 'hamstring_stretch', '2 set × 35 detik/sisi', 20],
    ['Seated Figure-Four Stretch', 'Glutes, Piriformis', 'Hips', 'Bodyweight', 'Beginner', 'Flexibility', 'home', 'hip_stretch', '2 set × 35 detik/sisi', 20],
    ['Quad Standing Stretch', 'Quadriceps', 'Hip Flexors', 'Bodyweight', 'Beginner', 'Flexibility', 'home', 'hamstring_stretch', '2 set × 30 detik/sisi', 15],
    ['Calf Wall Stretch', 'Gastrocnemius, Soleus', 'Achilles Tendon', 'Bodyweight', 'Beginner', 'Active Recovery', 'home', 'ankle_rock', '2 set × 35 detik/sisi', 15],
  ],
};

// Profil detail khusus untuk gerakan populer (dan generator kontekstual kaya untuk sisa dari 160 latihan)
const DETAILED_EXERCISE_PROFILES = {
  'Push-Up': {
    whatIsIt: 'Push-Up adalah latihan dorong berat badan (bodyweight compound) klasik yang dilakukan dalam posisi tengkurap lurus. Gerakan ini menurunkan dada mendekati lantai lalu mendorong tubuh kembali ke atas, melatih otot dada, bahu depan, trisep, dan stabilitas otot inti (core) secara bersamaan tanpa alat apa pun.',
    benefits: ['Membangun kekuatan otot dada, bahu depan, dan trisep secara fungsional.', 'Melatih otot perut & punggung bawah agar tubuh tetap lurus dan stabil.', 'Mudah disesuaikan — pemula bisa mulai dari lutut atau Incline Push-Up.'],
    tempo: '2-1-1 (turun 2 dtk, jeda 1 dtk, dorong 1 dtk)',
    formCheck: 'Arahkan siku sekitar 45° dari badan (bukan terbuka 90°), kencangkan perut & bokong sehingga garis kepala hingga tumit tetap lurus.',
  },
  'Incline Push-Up': {
    whatIsIt: 'Incline Push-Up adalah variasi Push-Up ramah pemula dengan tangan bertumpu di permukaan yang lebih tinggi (seperti meja kokoh, bangku, atau dinding). Sudut miring ini mengurangi beban berat badan sehingga cocok untuk mempelajari teknik dorong yang benar dan membangun fondasi otot dada bagian bawah.',
    benefits: ['Jauh lebih ringan dari Push-Up lantai sehingga sangat ideal untuk pemula.', 'Melatih postur dorong yang rapi tanpa tekanan berlebih di bahu.', 'Membantu transisi bertahap menuju Push-Up penuh di lantai.'],
    tempo: '2-1-2 (stabil & terkontrol)',
    formCheck: 'Pastikan tumpuan tangan kokoh tidak tergelincir, dada menyentuh tepi tumpuan, dan pinggul tidak turun melengkung.',
  },
  'Decline Push-Up': {
    whatIsIt: 'Decline Push-Up adalah variasi Push-Up tingkat menengah di mana posisi kaki lebih tinggi dari tangan (diletakkan di bangku atau tangga rendah). Peningkatan sudut kemiringan ini memindahkan lebih banyak beban ke otot dada bagian atas (upper chest) dan bahu depan.',
    benefits: ['Menekankan aktivasi dada bagian atas dan bahu depan.', 'Meningkatkan tantangan kekuatan tubuh bagian atas tanpa beban tambahan.', 'Melatih keseimbangan bahu dan kekuatan otot inti lebih intens.'],
    tempo: '2-1-1',
    formCheck: 'Jaga tulang belakang netral — jangan menundukkan kepala berlebihan atau membiarkan pinggang melengkung ke bawah.',
  },
  'Diamond Push-Up': {
    whatIsIt: 'Diamond Push-Up adalah variasi Push-Up dengan kedua telapak tangan dirapatkan di bawah dada hingga ibu jari dan jari telunjuk membentuk berlian. Posisi sempit ini menggeser fokus kerja utama ke otot trisep (belakang lengan) serta dada bagian tengah.',
    benefits: ['Sangat efektif membentuk kekuatan lengan belakang (trisep).', 'Melatih stabilitas pergelangan tangan dan otot dada bagian dalam.', 'Latihan bodyweight menantang yang bisa dilakukan di rumah.'],
    tempo: '2-1-1',
    formCheck: 'Jaga siku tetap dekat dengan rusuk saat turun. Jika pergelangan tangan terasa tidak nyaman, lebarkan sedikit jarak tangan.',
  },
  'Wide-Grip Push-Up': {
    whatIsIt: 'Wide-Grip Push-Up dilakukan dengan menempatkan kedua tangan lebih lebar dari lebar bahu. Jarak yang lebih lebar mengurangi keterlibatan trisep sehingga memberikan peregangan dan fokus beban lebih besar pada serat otot dada bagian luar.',
    benefits: ['Meningkatkan rentang kontraksi dada bagian luar.', 'Membantu variasi stimulus otot agar tidak monoton.', 'Melatih daya tahan tubuh bagian atas.'],
    tempo: '2-1-2',
    formCheck: 'Jangan melebarkan tangan terlalu ekstrem; cukup sekitar 1,3× lebar bahu agar sendi bahu tetap aman.',
  },
  'Barbell Bench Press': {
    whatIsIt: 'Barbell Bench Press adalah latihan beban utama (compound) untuk tubuh bagian atas yang dilakukan berbaring di bangku datar sambil menurunkan barbel terkontrol ke tengah dada lalu mendorongnya lurus ke atas.',
    benefits: ['Sangat efektif membangun kekuatan dan massa otot dada secara menyeluruh.', 'Turut memperkuat trisep dan bahu depan dalam satu gerakan efisien.', 'Memungkinkan progres beban yang terukur dari waktu ke waktu.'],
    tempo: '2-1-1',
    formCheck: 'Tarik tulang belikat ke belakang dan sedikit ke bawah di bangku, kaki menapak mantap di lantai, dan selalu gunakan spotter atau pengaman saat beban meningkat.',
  },
  'Dumbbell Bench Press': {
    whatIsIt: 'Dumbbell Bench Press adalah versi Bench Press menggunakan sepasang dumbbell. Karena tiap tangan bekerja mandiri, latihan ini membantu menyeimbangkan kekuatan antara sisi kiri dan kanan serta memberikan rentang gerak yang lebih alami bagi sendi bahu.',
    benefits: ['Memperbaiki ketidakseimbangan kekuatan lengan kiri & kanan.', 'Rentang gerak bahu terasa lebih bebas dan nyaman.', 'Melatih otot penstabil kecil di sekitar bahu.'],
    tempo: '2-1-2',
    formCheck: 'Turunkan dumbbell hingga sejajar samping dada dengan kontrol penuh, hindari membenturkan kedua dumbbell di atas.',
  },
  'Bodyweight Squat': {
    whatIsIt: 'Bodyweight Squat adalah gerakan jongkok berdiri dasar tanpa alat yang meniru aktivitas sehari-hari seperti duduk dan bangkit. Latihan ini menjadi fondasi utama untuk menguatkan paha depan (quadriceps), bokong (glutes), paha belakang, dan keseimbangan.',
    benefits: ['Memperkuat kaki dan sendi panggul untuk aktivitas harian maupun olahraga.', 'Meningkatkan mobilitas pergelangan kaki, lutut, dan pinggul.', 'Aman dilakukan kapan saja untuk pemula maupun pemanasan.'],
    tempo: '3-1-1 (turun lambat & rapi)',
    formCheck: 'Arahkan lutut sejajar ujung jari kaki (tidak menekuk ke dalam), jaga dada terbuka tegak, dan tumit tetap menapak di lantai.',
  },
  'Goblet Squat': {
    whatIsIt: 'Goblet Squat adalah squat menggunakan satu dumbbell yang dipegang vertikal tepat di depan dada seperti piala. Posisi beban di depan secara alami membantu punggung tetap tegak dan melatih keseimbangan otot inti.',
    benefits: ['Mengajarkan postur squat tegak yang aman bagi pemula.', 'Melatih paha depan, glutes, core, dan punggung atas bersamaan.', 'Lebih ramah untuk punggung bawah dibandingkan beban di belakang bahu.'],
    tempo: '3-1-1',
    formCheck: 'Peluk dumbbell dekat dada, siku mengarah ke dalam paha saat posisi bawah.',
  },
  'Barbell Back Squat': {
    whatIsIt: 'Barbell Back Squat adalah latihan kekuatan tubuh bagian bawah yang menempatkan barbel di punggung atas. Ini adalah salah satu gerakan paling lengkap untuk membangun kekuatan kaki, pinggul, dan kestabilan seluruh tubuh.',
    benefits: ['Membangun kekuatan maksimal paha depan, glutes, dan otot inti.', 'Melatih koordinasi tulang belakang dan tungkai bawah.', 'Memperkuat tulang dan stabilitas sendi jika dilakukan dengan teknik tepat.'],
    tempo: '3-1-1',
    formCheck: 'Pastikan pengaman rack terpasang, jaga punggung netral, dan hanya tingkatkan beban setelah teknik dasar mantap.',
  },
  'Pull-Up': {
    whatIsIt: 'Pull-Up adalah latihan tarik berat badan tingkat lanjutan dengan menggantung pada palang (telapak menghadap ke depan) lalu menarik tubuh hingga dagu mendekati atau melewati palang.',
    benefits: ['Membangun kekuatan punggung lebar (lats) dan otot genggaman.', 'Meningkatkan proporsi kekuatan tubuh bagian atas dan postur.', 'Bisa dilatih bertahap melalui Assisted Pull-Up atau Scapular Pull-Up.'],
    tempo: '1-1-3 (fokus turun perlahan)',
    formCheck: 'Mulai dengan menarik bahu turun menjauh dari telinga, hindari mengayunkan kaki (kipping).',
  },
  'Lat Pulldown': {
    whatIsIt: 'Lat Pulldown adalah latihan tarik menggunakan mesin kabel sambil duduk untuk menarik batang (bar) dari atas ke arah dada atas. Gerakan ini meniru pola Pull-Up dengan beban yang bisa diatur ringan hingga berat.',
    benefits: ['Alternatif terbaik untuk melatih otot sayap (lats) bagi pemula.', 'Beban dapat disesuaikan dengan aman untuk fokus teknik.', 'Membantu memperbaiki postur bahu yang membungkuk.'],
    tempo: '2-1-2',
    formCheck: 'Condongkan dada sedikit ke belakang tanpa mengayun pinggang; tarik dengan mengarah ke siku turun, bukan hanya jari.',
  },
  'Forearm Plank': {
    whatIsIt: 'Forearm Plank adalah latihan isometrik (menahan posisi diam) dengan tumpuan lengan bawah dan ujung kaki. Tujuannya melatih otot perut terdalam (transverse abdominis), punggung bawah, dan bahu agar tetap stabil.',
    benefits: ['Memperkuat pusat tubuh tanpa membebani leher seperti sit-up berlebihan.', 'Membantu menjaga postur berdiri dan duduk tetap tegak.', 'Mengurangi risiko pegal punggung bawah saat beraktivitas.'],
    tempo: 'Tahan stabil 30–45 detik',
    formCheck: 'Pastikan pinggul tidak jatuh ke lantai ataupun terlalu menungging ke atas; bernapaslah pendek & teratur.',
  },
  'Side Plank': {
    whatIsIt: 'Side Plank adalah latihan menahan tubuh miring bertumpu pada satu lengan bawah untuk memperkuat otot perut samping (obliques) dan kestabilan pinggul.',
    benefits: ['Melatih kekuatan pinggang samping dan keseimbangan tubuh.', 'Mendukung stabilitas tulang belakang dari gaya tekuk samping.', 'Dapat dipermudah dengan menekuk lutut bawah ke lantai.'],
    tempo: 'Tahan 25–35 detik per sisi',
    formCheck: 'Sejajarkan siku tepat di bawah bahu dan dorong pinggul naik agar tubuh membentuk garis lurus.',
  },
  'Dead Bug': {
    whatIsIt: 'Dead Bug dilakukan berbaring telentang sambil menggerakkan lengan dan kaki yang berlawanan secara perlahan ke arah lantai. Gerakan ini melatih otot perut bagian dalam untuk menahan punggung bawah tetap menempel aman di matras.',
    benefits: ['Sangat ramah bagi pemula dan aman untuk punggung bawah.', 'Mengasah koordinasi otak antara sisi kiri dan kanan tubuh.', 'Memperkuat stabilitas core jauh lebih efektif dari crunch cepat.'],
    tempo: '3-1-3 (lambat & fokus)',
    formCheck: 'Jangan biarkan punggung bawah melengkung terangkat dari matras saat kaki menjauh.',
  },
  'Bird Dog': {
    whatIsIt: 'Bird Dog dimulai dari posisi merangkak lalu merentangkan lengan kanan dan kaki kiri lurus bersamaan (bergantian). Latihan ini menstabilkan punggung bawah, glutes, dan koordinasi bahu.',
    benefits: ['Meningkatkan keseimbangan tulang belakang dan koordinasi tubuh.', 'Lembut pada sendi sehingga cocok untuk pemanasan atau pemulihan.', 'Memperkuat otot penopang postur di sepanjang punggung.'],
    tempo: '2-2-2 (tahan sejenak di puncak)',
    formCheck: 'Arahkan pandangan ke lantai di bawah wajah agar leher netral dan jaga pinggul tetap rata tidak miring.',
  },
  'Glute Bridge': {
    whatIsIt: 'Glute Bridge adalah latihan berbaring telentang dengan lutut ditekuk lalu mendorong pinggul naik hingga bahu, pinggul, dan lutut membentuk garis lurus. Sangat efektif untuk mengaktifkan otot bokong (glutes) dan paha belakang.',
    benefits: ['Mengaktifkan otot bokong yang sering pasif akibat terlalu lama duduk.', 'Mendukung stabilitas panggul dan kesehatan punggung bawah.', 'Aman dan mudah dimodifikasi untuk semua tingkat kebugaran.'],
    tempo: '2-2-2 (jeda di puncak)',
    formCheck: 'Dorong lewat tumit dan kencangkan bokong di puncak, hindari mendorong perut terlalu tinggi hingga pinggang sakit.',
  },
  'Dumbbell Biceps Curl': {
    whatIsIt: 'Dumbbell Biceps Curl adalah latihan isolasi lengan klasik dengan menekuk siku untuk mengangkat dumbbell ke arah bahu. Gerakan ini melatih otot lengan depan (biceps brachii) secara terfokus.',
    benefits: ['Meningkatkan kekuatan dan bentuk otot lengan depan.', 'Membantu daya tahan membawa/menarik barang dalam keseharian.', 'Bisa dilakukan berdiri maupun duduk di rumah atau gym.'],
    tempo: '2-1-3 (turun perlahan)',
    formCheck: 'Kunci posisi siku di samping tubuh — hindari mengayunkan punggung saat mengangkat beban.',
  },
  'Triceps Rope Pushdown': {
    whatIsIt: 'Triceps Rope Pushdown adalah latihan kabel menggunakan pegangan tali yang ditarik lurus ke bawah hingga lengan lurus. Pegangan tali memudahkan membuka pergelangan sedikit di bawah untuk kontraksi maksimal pada otot trisep.',
    benefits: ['Mengisolasi otot trisep di belakang lengan dengan sangat rapi.', 'Nyaman untuk pergelangan tangan dibandingkan batang besi kaku.', 'Membantu meningkatkan kekuatan gerakan dorong seperti Push-Up & Bench Press.'],
    tempo: '2-1-2',
    formCheck: 'Jaga siku tetap menempel di dekat pinggang dan gerakkan hanya lengan bawah.',
  },
  'Dumbbell Lateral Raise': {
    whatIsIt: 'Dumbbell Lateral Raise adalah gerakan mengangkat sepasang dumbbell ringan ke samping tubuh hingga sejajar bahu untuk melatih otot bahu samping (lateral deltoid).',
    benefits: ['Membentuk bahu lebih proporsional dan stabil.', 'Membantu menjaga kesehatan sendi bahu dengan beban ringan terkontrol.', 'Melatih kontrol otot kecil tanpa ketergantungan momentum.'],
    tempo: '2-1-2',
    formCheck: 'Gunakan beban ringan, tekuk siku sedikit, dan angkat tidak melebihi garis tinggi bahu.',
  },
  'Face Pull': {
    whatIsIt: 'Face Pull adalah latihan kabel dengan menarik tali ke arah dahi/wajah sambil membuka kedua tangan ke luar. Gerakan ini melatih bahu belakang dan otot rotator cuff untuk postur bahu yang sehat.',
    benefits: ['Penyeimbang terbaik bagi latihan dada & aktivitas menunduk/mengetik.', 'Memperkuat stabilitas sendi bahu guna mengurangi risiko cedera.', 'Membantu memperbaiki postur bahu bungkuk.'],
    tempo: '2-2-2',
    formCheck: 'Fokus menarik sambil memutar ibu jari menghadap ke belakang, jangan menahan beban terlalu berat.',
  },
  'Romanian Deadlift': {
    whatIsIt: 'Romanian Deadlift (RDL) adalah latihan engsel pinggul (hip hinge) dengan mendorong bokong ke belakang sementara lutut sedikit ditekuk dan beban meluncur dekat paha menuju pertengahan tulang kering.',
    benefits: ['Sangat efektif melatih paha belakang (hamstrings) dan bokong (glutes).', 'Meningkatkan kekuatan punggung bawah dan kestabilan genggaman.', 'Mengajarkan pola membungkuk aman dalam kehidupan sehari-hari.'],
    tempo: '3-1-1',
    formCheck: 'Jaga punggung selalu rata/netral sepanjang gerakan dan hentikan turun saat punggung mulai membulat.',
  },
  'Jumping Jacks': {
    whatIsIt: 'Jumping Jacks adalah latihan kardio dinamis tanpa alat dengan melompat kecil sambil membuka kaki dan mengangkat kedua tangan ke atas kepala secara ritmis, lalu kembali ke posisi rapat.',
    benefits: ['Cepat menaikkan denyut jantung untuk pemanasan maupun sesi kardio singkat.', 'Melatih koordinasi gerak tubuh atas dan bawah.', 'Tidak membutuhkan ruang luas ataupun peralatan.'],
    tempo: 'Ritmis & stabil 30–45 detik',
    formCheck: 'Mendarat lembut dengan ujung kaki depan dan lutut sedikit rileks; versi low-impact bisa dilakukan dengan melangkahkan kaki satu per satu.',
  },
  'Jump Rope (Basic Bounce)': {
    whatIsIt: 'Jump Rope (lompat tali) adalah latihan kardio efektif menggunakan lompatan rendah yang konsisten melewati putaran tali. Latihan ini membangun daya tahan jantung, otot betis, koordinasi, dan kelincahan kaki.',
    benefits: ['Sangat efisien melatih kebugaran kardiorespirasi dalam waktu singkat.', 'Menguatkan otot betis, pergelangan kaki, dan kelincahan.', 'Bisa dilakukan di halaman atau ruang terbuka rumah.'],
    tempo: 'Ritmis, lompat rendah (±2–3 cm)',
    formCheck: 'Putar tali menggunakan pergelangan tangan (bukan bahu besar) dan gunakan alas kaki empuk.',
  },
  'Cat-Cow Stretch': {
    whatIsIt: 'Cat-Cow Stretch adalah peregangan tulang belakang dinamis dari posisi merangkak: punggung dilengkungkan lembut ke atas seperti kucing ("Cat") lalu diturunkan perlahan sambil membuka dada ("Cow").',
    benefits: ['Mengurangi rasa kaku di punggung atas, bawah, dan leher.', 'Meningkatkan kelenturan dan kesadaran gerak tulang belakang.', 'Cocok untuk pemanasan pagi maupun pendinginan setelah duduk lama.'],
    tempo: 'Mengikuti alur napas 3–4 dtk/tahap',
    formCheck: 'Gerakkan lembut tanpa memaksa tulang belakang ke ujung yang terasa nyeri.',
  },
  "Child's Pose": {
    whatIsIt: "Child's Pose adalah pose relaksasi di atas matras dengan duduk di atas tumit, tubuh diturunkan ke depan, dan kedua lengan memanjang rileks. Memberikan peregangan lembut pada punggung bawah, bahu, dan pinggul.",
    benefits: ['Membantu menenangkan napas dan detak jantung setelah latihan.', 'Meredakan ketegangan ringan pada pinggang dan bahu.', 'Ideal sebagai penutup sesi atau bagian dari pemulihan aktif.'],
    tempo: 'Tahan rileks 30–45 detik',
    formCheck: 'Jika lutut terasa tidak nyaman, lebarkan jarak kedua lutut atau selipkan bantal tipis di belakang lutut.',
  },
  "World's Greatest Stretch": {
    whatIsIt: "World's Greatest Stretch adalah kombinasi mobilitas menyeluruh dari posisi lunge dalam: menurunkan siku dekat pergelangan kaki depan lalu memutar dada terbuka ke arah langit-langit.",
    benefits: ['Membuka mobilitas pinggul, paha belakang, dada, dan punggung atas sekaligus.', 'Pemanasan terbaik sebelum sesi kekuatan penuh atau lari.', 'Mengoptimalkan kelancaran rentang gerak seluruh tubuh.'],
    tempo: 'Tenang & terkontrol',
    formCheck: 'Lakukan tiap transisi tanpa terburu-buru; rasakan regangan nyaman di pinggul dan rotasi lembut di punggung atas.',
  },
  'Shadow Boxing': {
    whatIsIt: 'Shadow Boxing adalah latihan kardio tanpa kontak fisik dengan melakukan kombinasi pukulan lurus, silang, dan langkah kaki ringan di udara sesuai ritme.',
    benefits: ['Meningkatkan stamina jantung, kelincahan bahu, dan koordinasi.', 'Cara seru dan bebas stres untuk bergerak aktif di rumah.', 'Mudah disesuaikan kecepatannya sesuai energi harian.'],
    tempo: 'Ritmis 90 detik per ronde',
    formCheck: 'Jaga lutut tetap rileks, putar pinggul halus saat memukul, dan hindari mengunci siku terlalu keras.',
  },
  'Mountain Climber': {
    whatIsIt: 'Mountain Climber dilakukan dari posisi push-up tinggi dengan menarik lutut bergantian cepat atau sedang menuju dada seperti berlari di lantai.',
    benefits: ['Melatih otot inti (core) dan ketahanan jantung sekaligus.', 'Menguatkan bahu dan fleksor pinggul.', 'Dapat dilakukan lambat untuk fokus core atau ritmis untuk kardio.'],
    tempo: 'Ritmis terkontrol',
    formCheck: 'Pertahankan pinggul tetap rendah sejajar bahu — hindari memantul ke atas.',
  },
};

const getStartingPositionText = (category, equipment) => {
  if (category === 'Chest') return `Atur bahu turun dan terkunci stabil menggunakan ${equipment}. Jaga tulang belakang netral, dada sedikit terbuka, dan telapak kaki menapak mantap.`;
  if (category === 'Back') return `Berdiri atau duduk tegak dengan dada terbuka. Pegang ${equipment} dengan genggaman seimbang tanpa membungkukkan punggung bawah.`;
  if (category === 'Shoulder') return `Posisikan tubuh stabil, aktifkan otot perut ringan agar pinggang tidak melengkung berlebihan saat menyiapkan ${equipment}.`;
  if (category === 'Arms') return `Rapatkan siku alami di dekat tubuh atau pada tumpuan agar fokus kerja otot lengan terarah menggunakan ${equipment}.`;
  if (category === 'Legs') return `Buka kaki selebar bahu dengan jari kaki sedikit mengarah ke luar. Distribusikan berat badan merata di seluruh telapak kaki.`;
  if (category === 'Core') return `Atur posisi tubuh sejajar di matras atau permukaan stabil. Tarik pusar lembut ke arah tulang belakang tanpa menahan napas.`;
  if (category === 'Cardio') return `Siapkan ruang gerak bebas hambatan dengan alas kaki nyaman. Mulai dengan postur rileks dan bahu tidak tegang.`;
  return `Ambil posisi nyaman di atas matras tanpa rasa tertarik tajam pada sendi. Fokus pada kelancaran napas sejak awal.`;
};

const getBreathingText = (category) => {
  if (category === 'Cardio') return 'Bernapas teratur dan ritmis lewat hidung dan mulut. Gunakan "talk test" — Anda masih bisa mengucapkan kalimat pendek dengan nyaman.';
  if (category === 'Mobility') return 'Tarik napas dalam lewat hidung (3–4 detik), lalu hembuskan panjang perlahan lewat mulut (4–5 detik) agar otot lebih rileks.';
  return 'Tarik napas terkontrol pada fase turun/persiapan (eksentrik), lalu hembuskan napas mantap saat mendorong/menarik beban (konsentrik). Jangan menahan napas.';
};

const getDefaultBenefits = (name, category, targetMuscle) => {
  if (category === 'Cardio') return [`Meningkatkan kapasitas jantung dan paru melalui ritme ${name}.`, `Membantu melatih otot ${targetMuscle} dan kebugaran harian.`, 'Mendukung suasana hati segar dan kualitas tidur lebih nyenyak.'];
  if (category === 'Mobility') return [`Meningkatkan kelenturan dan rentang gerak nyaman pada ${targetMuscle}.`, 'Membantu mengurangi kekakuan otot setelah duduk lama atau latihan.', 'Mendukung pemulihan aktif dan kualitas postur tubuh.'];
  return [`Menguatkan otot utama ${targetMuscle} secara aman dan terukur.`, `Membantu stabilitas sendi dan kontrol postur selama ${name}.`, 'Mendukung keseimbangan kekuatan jangka panjang bila dilakukan konsisten.'];
};

// Membangun 160 latihan unik dengan keterangan super lengkap (termasuk whatIsIt, benefits, tempo, formCheck)
const FULL_EXERCISE_LIBRARY = (() => {
  const seenNames = new Set();
  const list = [];
  Object.entries(EXERCISE_CATALOG_RAW).forEach(([category, items]) => {
    items.forEach((row, idx) => {
      const [name, targetMuscle, secondaryMuscle, equipment, difficulty, exerciseType, env, illusType, prescription, restSec] = row;
      const key = name.toLowerCase().trim();
      if (seenNames.has(key)) return;
      seenNames.add(key);
      const slug = key.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      const easier = items.find((it) => it[4] === 'Beginner' && it[0] !== name) || items[(idx + 1) % items.length];
      const variation = items[(idx + 3) % items.length];
      const setsMatch = prescription.match(/(\d+)\s*(?:set|×)/i);
      const recommendedSets = setsMatch ? `${setsMatch[1]} set` : (category === 'Cardio' ? '1 sesi kontinu / interval' : '2–3 set');
      const streakActivityGroup =
        category === 'Cardio' ? 'Cardio'
        : exerciseType === 'Flexibility' ? 'Flexibility'
        : exerciseType === 'Active Recovery' ? 'Active Recovery'
        : category === 'Mobility' ? 'Mobility'
        : 'Strength training';

      const customProfile = DETAILED_EXERCISE_PROFILES[name];
      const whatIsIt = customProfile?.whatIsIt || `${name} adalah latihan ${CATEGORY_LABELS[category] || category} bertipe ${exerciseType.toLowerCase()} yang menggunakan ${equipment === 'Bodyweight' ? 'berat badan sendiri' : equipment} untuk melatih ${targetMuscle} serta melibatkan ${secondaryMuscle} sebagai otot pendukung.`;
      const benefits = customProfile?.benefits || getDefaultBenefits(name, category, targetMuscle);
      const tempo = customProfile?.tempo || (category === 'Cardio' ? 'Ritmis & nyaman' : category === 'Mobility' ? 'Tahan / mengalir pelan' : '2-1-2 (terkontrol)');
      const formCheck = customProfile?.formCheck || `Jaga tulang belakang netral, stabilkan bahu/pinggul, dan hindari mengayun beban saat melakukan ${name}.`;

      const exObj = {
        id: `ex-${category.toLowerCase()}-${String(idx + 1).padStart(2, '0')}-${slug.slice(0, 14)}`,
        name,
        category,
        categoryLabel: CATEGORY_LABELS[category] || category,
        targetMuscle,
        secondaryMuscle,
        equipment,
        difficulty,
        exerciseType,
        streakActivityGroup,
        environment: env,
        noEquipment: equipment === 'Bodyweight',
        illusType,
        recommendedSets,
        prescription,
        restSec,
        durationMin: category === 'Cardio' ? 20 : category === 'Mobility' ? 8 : 10,
        whatIsIt,
        shortSummary: whatIsIt.length > 102 ? `${whatIsIt.slice(0, 99).trim()}…` : whatIsIt,
        description: whatIsIt,
        benefits,
        tempo,
        formCheck,
        startingPosition: getStartingPositionText(category, equipment),
        instructions: [
          `Posisi awal: ${getStartingPositionText(category, equipment)}`,
          `Mulai gerakan ${name} secara perlahan mengikuti tempo ${tempo}, fokus merasakan kontraksi pada ${targetMuscle}.`,
          `Cek postur kunci: ${formCheck}`,
          `Kembali ke posisi semula secara terkontrol tanpa memantul atau menjatuhkan beban tiba-tiba.`,
        ],
        breathingPattern: getBreathingText(category),
        commonMistakes: [
          'Menggunakan ayunan momentum tubuh sehingga otot utama kurang bekerja maksimal.',
          'Menahan napas terus-menerus selama gerakan berlangsung.',
          'Memaksakan beban berat atau rentang gerak saat teknik dasar belum stabil.',
        ],
        safetyTips: 'Lakukan pemanasan dinamis 3–5 menit sebelum memulai. Hentikan seketika bila muncul nyeri tajam pada sendi, sesak napas berat, atau pusing. Pilih alternatif lebih ringan jika diperlukan.',
        alternativeExercise: easier[0],
        variationExercise: variation[0],
      };
      exObj.muscleIds = extractExerciseMuscleIds(exObj);
      list.push(exObj);
    });
  });
  return list;
})();

// Honest manifest for individual local workout art. Until a reviewed image file is
// added for an exercise, its existing SVG illustration remains the visual fallback.
const WORKOUT_ASSET_MANIFEST = Object.freeze(FULL_EXERCISE_LIBRARY.map((exercise) => ({
  exerciseId: exercise.id,
  imagePath: `/assets/workouts/${exercise.id}/`,
  imagePhases: ['start.webp', 'movement.webp', 'finish.webp'],
  altText: `Tahapan demonstrasi ${exercise.name}`,
  status: 'pending-reviewed-assets',
})));

const findExerciseByName = (name) => {
  if (!name) return null;
  const target = String(name).toLowerCase().trim();
  const exact = FULL_EXERCISE_LIBRARY.find((e) => e.name.toLowerCase() === target);
  if (exact) return exact;
  return FULL_EXERCISE_LIBRARY.find((e) => e.name.toLowerCase().includes(target) || target.includes(e.name.toLowerCase())) || null;
};

const WORKOUT_COLLECTIONS = [
  { id: 'col-home', title: 'Tanpa Alat (Rumah)', desc: 'Praktis kapan saja tanpa gym.', color: '#10B981', icon: Home },
  { id: 'col-beginner', title: 'Ramah Pemula', desc: 'Fondasi gerak aman & stabil.', color: '#38BDF8', icon: ShieldCheck },
  { id: 'col-mobility', title: 'Mobility & Recovery', desc: 'Rilekskan bahu & punggung.', color: '#A855F7', icon: Wind },
  { id: 'col-core', title: 'Core & Stabilitas', desc: 'Perkuat pusat & postur.', color: '#F97316', icon: Target },
];

const WORKOUT_TEMPLATES = [
  {
    id: 'tpl-beginner',
    title: 'Full Body Foundation',
    level: 'Beginner',
    duration: '35 Menit',
    desc: 'Fondasi menyeluruh dengan teknik dasar aman, ideal untuk memulai rutinitas MRA GYM.',
    exerciseNames: ['Bodyweight Squat', 'Push-Up', 'Lat Pulldown', 'Forearm Plank', 'Cat-Cow Stretch'],
  },
  {
    id: 'tpl-home',
    title: 'Home Bodyweight Flow',
    level: 'Beginner',
    duration: '25 Menit',
    desc: 'Latihan penuh di rumah tanpa alat khusus untuk menjaga konsistensi mingguan.',
    exerciseNames: ['Incline Push-Up', 'Reverse Lunges', 'Glute Bridge', 'Dead Bug', 'Bird Dog'],
  },
  {
    id: 'tpl-balanced',
    title: 'Upper / Lower Balanced',
    level: 'Intermediate',
    duration: '45 Menit',
    desc: 'Kombinasi seimbang dorong-tarik dan kaki dengan waktu istirahat nyaman.',
    exerciseNames: ['Dumbbell Bench Press', 'Seated Cable Row', 'Seated Dumbbell Shoulder Press', 'Bulgarian Split Squat', 'Side Plank'],
  },
  {
    id: 'tpl-strength',
    title: 'Controlled Strength Build',
    level: 'Advanced',
    duration: '50 Menit',
    desc: 'Penguatan beban terkontrol dengan stabilitas core dan mobilitas penutup.',
    exerciseNames: ['Romanian Deadlift', 'Incline Dumbbell Press', 'One-Arm Dumbbell Row', 'Triceps Rope Pushdown', 'Hollow Body Hold'],
  },
  {
    id: 'tpl-recovery',
    title: 'Active Recovery & Mobility',
    level: 'Recovery',
    duration: '20 Menit',
    desc: 'Sesi ringan untuk mengurangi kekakuan otot, meningkatkan kelenturan, dan menjaga ritme sehat.',
    exerciseNames: ['Cat-Cow Stretch', "Child's Pose", '90/90 Hip Rotation', "World's Greatest Stretch", 'Ankle Mobility Rocks'],
  },
];

// ============================================================================
// 5. QUESTS, DUNGEONS, INVENTORY, 20 ACHIEVEMENTS & NUTRITION ARTICLES
// ============================================================================
const QUEST_DEFINITIONS = [
  { id: 'q-daily-1', type: 'Daily Quest', title: 'Selesaikan 1 Sesi Latihan', desc: 'Lakukan 1 sesi latihan atau pemulihan aktif hari ini.', difficulty: 'Easy', target: 1, exp: 45, metric: 'workoutsToday', windowLabel: 'Hari ini' },
  { id: 'q-daily-2', type: 'Daily Quest', title: 'Mobilitas & Hidrasi Sehat', desc: 'Lakukan peregangan ringan atau catat jurnal kesehatan hari ini.', difficulty: 'Easy', target: 1, exp: 35, metric: 'manualOrHealth', windowLabel: 'Hari ini', attrBonus: { Mobility: 1, Discipline: 1 } },
  { id: 'q-daily-3', type: 'Daily Quest', title: 'Catat Pengukuran Tubuh', desc: 'Tambahkan catatan pengukuran tubuh baru secara netral.', difficulty: 'Easy', target: 1, exp: 30, metric: 'measurementsLogged', windowLabel: 'Opsional', attrBonus: { Discipline: 1 } },
  { id: 'q-daily-rest', type: 'Daily Quest', title: 'Hari Istirahat Terencana', desc: 'Istirahat adalah bagian penting dari progres. Tandai saat tubuh butuh pulih.', difficulty: 'Recovery', target: 1, exp: 35, metric: 'restDay', windowLabel: 'Hari ini', attrBonus: { Discipline: 2, Mobility: 1 } },
  { id: 'q-weekly-1', type: 'Weekly Quest', title: 'Konsistensi 3 Sesi Mingguan', desc: 'Capai 3 sesi latihan dalam 7 hari terakhir.', difficulty: 'Normal', target: 3, exp: 120, metric: 'workoutsWeek', windowLabel: '7 Hari', attrBonus: { Discipline: 2, Endurance: 1 } },
  { id: 'q-weekly-2', type: 'Weekly Quest', title: 'Eksplorasi 3 Kategori Latihan', desc: 'Latih minimal 3 kategori berbeda (mis. Legs, Back, Mobility).', difficulty: 'Normal', target: 3, exp: 100, metric: 'uniqueCategories', windowLabel: 'Semua waktu', attrBonus: { Strength: 1, Agility: 1 } },
  { id: 'q-monthly-1', type: 'Monthly Challenge', title: 'Disiplin MRA GYM: 12 Sesi', desc: 'Selesaikan total 12 sesi latihan atau pemulihan secara bertahap.', difficulty: 'Hard', target: 12, exp: 350, metric: 'totalWorkouts', windowLabel: 'Milestone', attrBonus: { Discipline: 4, Endurance: 2 }, rewardItem: 'title-iron-will' },
  { id: 'q-special-1', type: 'Special Quest', title: 'Kebangkitan Pertama', desc: 'Selesaikan latihan pertama Anda untuk membuka bingkai Electric.', difficulty: 'Special', target: 1, exp: 80, metric: 'totalWorkouts', windowLabel: 'Sekali saja', attrBonus: { Strength: 1, Discipline: 1 }, rewardItem: 'frame-electric' },
];

const DUNGEON_DEFINITIONS = [
  {
    id: 'dg-strength', artwork: 'stone', title: 'Stone Gate', subtitle: 'Strength Dungeon', difficulty: 'Pemula–Menengah', estMinutes: 18, minLevel: 1, exp: 95, rewardItem: 'badge-stone-breaker', attrBonus: { Strength: 3, Discipline: 1 },
    desc: 'Uji kestabilan postur dan kontrol kekuatan dengan tempo lambat serta istirahat memadai.',
    steps: [
      'Pemanasan sendi bahu & pinggul (3 menit)',
      '2 set × 10 Bodyweight Squat terkontrol (istirahat 60d)',
      '2 set × 8 Push-Up / Incline Push-Up aman (istirahat 60d)',
      'Cek kenyamanan sendi dan napas kembali stabil',
    ],
  },
  {
    id: 'dg-endurance', artwork: 'rift', title: 'Blue Rift', subtitle: 'Endurance Dungeon', difficulty: 'Menengah', estMinutes: 20, minLevel: 2, exp: 110, rewardItem: 'badge-rift-runner', attrBonus: { Endurance: 3, Agility: 1 },
    desc: 'Latih kapasitas jantung dan pernapasan pada tempo bicara nyaman (Zone 2).',
    steps: [
      'Jalan santai pemanasan (3 menit)',
      '10–15 menit jalan cepat / jogging ringan',
      'Pendinginan pernapasan lambat (2 menit)',
    ],
  },
  {
    id: 'dg-agility', artwork: 'shadow', title: 'Shadow Step', subtitle: 'Agility Dungeon', difficulty: 'Menengah', estMinutes: 15, minLevel: 3, exp: 115, rewardItem: 'bg-shadow-grid', attrBonus: { Agility: 3, Endurance: 1 },
    desc: 'Asah koordinasi gerak kaki, kontrol ritme, dan keseimbangan tubuh.',
    steps: [
      'Ankle Mobility Rocks 10x per kaki',
      '2 set × 30 detik Low-Impact Step Touch',
      '2 set × 8 Reverse Lunges bergantian pelan',
      'Latihan keseimbangan 1 kaki 20 detik/sisi',
    ],
  },
  {
    id: 'dg-recovery', artwork: 'sanctuary', title: 'Sanctuary', subtitle: 'Recovery Dungeon', difficulty: 'Semua Level', estMinutes: 12, minLevel: 1, exp: 70, rewardItem: 'title-balanced-soul', attrBonus: { Mobility: 3, Discipline: 2 },
    desc: 'Selalu terbuka tanpa penalti! Fokus pada mobilitas, relaksasi, dan kualitas tidur.',
    steps: [
      'Cat-Cow Stretch 10 pengulangan perlahan',
      '90/90 Hip Rotation 6x per sisi',
      'Open Book Stretch 8x per sisi',
      'Minum air putih & rencanakan tidur cukup malam ini',
    ],
  },
];

const INVENTORY_DEFINITIONS = [
  { id: 'frame-default', name: 'Frame Standar MRA', type: 'Avatar Frame', desc: 'Bingkai geometris yang mengikuti warna tema aktif.', defaultOwned: true, accentToken: 'var(--accent-primary)' },
  { id: 'frame-electric', name: 'Electric Surge Frame', type: 'Avatar Frame', desc: 'Dari Special Quest: Kebangkitan Pertama.', accentToken: '#00D4FF' },
  { id: 'frame-monarch', name: 'Monarch Violet Halo', type: 'Avatar Frame', desc: 'Dari Achievement: Level 10.', accentToken: '#A855F7' },
  { id: 'title-novice', name: 'Awakened Trainee', type: 'Title', desc: 'Gelar awal di MRA GYM.', defaultOwned: true, accentToken: 'var(--text-muted)' },
  { id: 'title-iron-will', name: 'Iron Will Athlete', type: 'Title', desc: 'Dari Monthly Challenge: 12 Sesi.', accentToken: 'var(--accent-primary)' },
  { id: 'title-balanced-soul', name: 'Keeper of Recovery', type: 'Title', desc: 'Dari Recovery Dungeon: Sanctuary.', accentToken: 'var(--success)' },
  { id: 'badge-stone-breaker', name: 'Stone Gate Cleared', type: 'Badge', desc: 'Lencana penaklukan Strength Dungeon.', accentToken: '#38BDF8' },
  { id: 'badge-rift-runner', name: 'Blue Rift Runner', type: 'Badge', desc: 'Lencana penaklukan Endurance Dungeon.', accentToken: '#818CF8' },
  { id: 'bg-default', name: 'Dynamic Theme Horizon', type: 'Profile Background', desc: 'Latar belakang dinamis yang otomatis mengikuti tema global.', defaultOwned: true, cssToken: 'var(--hero-bg)' },
  { id: 'bg-shadow-grid', name: 'Rift Horizon Aura', type: 'Profile Background', desc: 'Dari Agility Dungeon: Shadow Step.', cssToken: 'linear-gradient(135deg, var(--surface-secondary) 0%, var(--card-background-alt) 50%, var(--accent-soft) 100%)' },
  { id: 'theme-unlock-violet', name: 'MRA Studio Vault Emblem', type: 'Cosmetic Theme', desc: 'Bonus kosmetik untuk semua tema gratis tanpa bayar.', defaultOwned: true, accentToken: '#E879F9' },
];

const STREAK_MILESTONES = [3, 7, 14, 21, 30, 60, 100];

const NUTRITION_GUIDE_SECTIONS = [
  {
    id: 'Protein & Pemulihan', icon: Shield, colorToken: 'var(--accent-primary)', source: 'Kemenkes RI & ACSM',
    summary: 'Mendukung perbaikan jaringan otot dan pertumbuhan sehat pada remaja maupun dewasa aktif.',
    points: ['Sumber harian terjangkau: telur, ikan, ayam, tahu, tempe, kacang-kacangan, dan susu/yogurt.', 'Bagi asupan protein merata di waktu makan utama agar lebih nyaman bagi pencernaan.'],
  },
  {
    id: 'Karbohidrat Energi', icon: Zap, colorToken: 'var(--warning)', source: 'WHO & Kemenkes RI',
    summary: 'Sumber energi utama bagi otak saat belajar dan otot saat bergerak.',
    points: ['Pilih karbohidrat kompleks seperti nasi, ubi, kentang, oat, jagung, atau roti gandum.', 'Makan cukup sebelum dan sesudah aktivitas agar tubuh tetap bertenaga.'],
  },
  {
    id: 'Lemak Sehat', icon: Heart, colorToken: 'var(--accent-secondary)', source: 'WHO',
    summary: 'Berperan dalam kesehatan hormon, otak, dan penyerapan vitamin A, D, E, K.',
    points: ['Contoh sumber: alpukat, kacang tanah/almond, ikan laut (kembung/sarden), wijen, dan minyak zaitun.', 'Hindari menghilangkan lemak total dari menu harian.'],
  },
  {
    id: 'Isi Piringku Seimbang', icon: Apple, colorToken: 'var(--success)', source: 'Kemenkes RI',
    summary: 'Pola makan seimbang tanpa pembatasan ekstrem atau diet ketat tidak aman.',
    points: ['Isi sekitar setengah piring dengan sayur dan buah beragam warna untuk serat, vitamin, dan mineral.', 'Dengarkan sinyal lapar dan kenyang alami; semua makanan dapat dinikmati secara wajar.'],
  },
  {
    id: 'Hidrasi Cerdas', icon: Droplets, colorToken: 'var(--chart-tertiary)', source: 'NHS & CDC',
    summary: 'Kebutuhan cairan berbeda tiap orang sesuai ukuran tubuh, aktivitas, dan cuaca.',
    points: ['Minum air putih bertahap sepanjang hari tanpa menunggu rasa haus berat.', 'Warna urine kuning pucat dapat menjadi petunjuk umum hidrasi cukup (bukan target kaku).'],
  },
  {
    id: 'Tidur & Istirahat', icon: Moon, colorToken: 'var(--chart-secondary)', source: 'CDC & NHS',
    summary: 'Adaptasi kebugaran justru terjadi ketika tubuh beristirahat dan tidur cukup.',
    points: ['Remaja umumnya membutuhkan 8–10 jam tidur; dewasa sekitar 7–9 jam per malam.', 'Jika ada keluhan kesehatan atau kebutuhan khusus, konsultasikan dengan tenaga kesehatan.'],
  },
];

// ============================================================================
// 6. STREAK CALCULATION ENGINE
// ============================================================================
function getUniqueActiveDatesFromWorkouts(state) {
  const tz = state?.streak?.timezone || DEFAULT_TIMEZONE;
  const savedSet = new Set(state?.streak?.activeDates || []);
  (state?.workouts || []).forEach((w) => {
    if (w?.date && w.completed !== false) savedSet.add(toLocalISOFromStr(w.date, tz));
  });
  return Array.from(savedSet).sort();
}

function getUniqueRestDates(state) {
  const tz = state?.streak?.timezone || DEFAULT_TIMEZONE;
  const s = new Set([...(state?.restDays || []), ...(state?.streak?.restDates || [])]);
  return Array.from(s).map((d) => toLocalISOFromStr(d, tz)).filter(Boolean).sort();
}

function computeStreakSnapshot(state) {
  const sk = state?.streak || {};
  const tz = sk.timezone || DEFAULT_TIMEZONE;
  const mode = sk.mode === 'weekly' ? 'weekly' : 'daily';
  const weeklyGoalDays = Math.max(1, Math.min(7, Number(sk.weeklyGoalDays) || 3));
  const todayISO = formatDateInTimezone(new Date(), tz);
  const activeDatesArr = getUniqueActiveDatesFromWorkouts(state);
  const activeSet = new Set(activeDatesArr);
  const restSet = new Set(getUniqueRestDates(state));
  const totalActiveDays = activeSet.size;

  const thisWeekKey = getWeekKeyMonday(todayISO);
  const thisWeekActiveDays = activeDatesArr.filter((d) => getWeekKeyMonday(d) === thisWeekKey).length;
  const weeklyConsistencyPct = Math.min(100, Math.round((thisWeekActiveDays / weeklyGoalDays) * 100));

  let bestDaily = 0;
  const allCombinedSorted = Array.from(new Set([...activeDatesArr, ...Array.from(restSet)])).sort();
  if (allCombinedSorted.length > 0) {
    let run = 0;
    let hasWorkoutInRun = false;
    let prevDate = null;
    for (const d of allCombinedSorted) {
      if (prevDate && shiftDateISO(prevDate, 1) === d) run += activeSet.has(d) ? 1 : 0;
      else { run = activeSet.has(d) ? 1 : 0; hasWorkoutInRun = activeSet.has(d); }
      if (activeSet.has(d)) hasWorkoutInRun = true;
      if (hasWorkoutInRun && run > bestDaily) bestDaily = run;
      prevDate = d;
    }
  }

  let currentDaily = 0;
  let cursor = todayISO;
  if (!activeSet.has(cursor) && !restSet.has(cursor)) cursor = shiftDateISO(cursor, -1);
  while (activeSet.has(cursor) || restSet.has(cursor)) {
    if (activeSet.has(cursor)) currentDaily += 1;
    cursor = shiftDateISO(cursor, -1);
  }

  const weekCounts = {};
  activeDatesArr.forEach((d) => {
    const wk = getWeekKeyMonday(d);
    weekCounts[wk] = (weekCounts[wk] || 0) + 1;
  });
  const sortedWeeks = Object.keys(weekCounts).sort();
  let bestWeekly = 0;
  if (sortedWeeks.length > 0) {
    let wRun = 0;
    let prevWk = null;
    for (const wk of sortedWeeks) {
      if (weekCounts[wk] >= weeklyGoalDays) {
        if (prevWk && shiftDateISO(prevWk, 7) === wk) wRun += 1;
        else wRun = 1;
        if (wRun > bestWeekly) bestWeekly = wRun;
        prevWk = wk;
      } else { wRun = 0; prevWk = null; }
    }
  }

  let currentWeekly = 0;
  let wkCursor = thisWeekKey;
  if ((weekCounts[wkCursor] || 0) < weeklyGoalDays) wkCursor = shiftDateISO(wkCursor, -7);
  while ((weekCounts[wkCursor] || 0) >= weeklyGoalDays) {
    currentWeekly += 1;
    wkCursor = shiftDateISO(wkCursor, -7);
  }

  const savedBest = Math.max(Number(sk.bestStreak) || 0, mode === 'weekly' ? bestWeekly : bestDaily);
  const currentStreak = mode === 'weekly' ? currentWeekly : currentDaily;

  return {
    mode, tz, todayISO, currentStreak,
    bestStreak: Math.max(savedBest, currentStreak),
    dailyCurrent: currentDaily,
    weeklyCurrent: currentWeekly,
    totalActiveDays,
    thisWeekActiveDays,
    weeklyGoalDays,
    weeklyConsistencyPct,
    activeDates: activeDatesArr,
    activeSet, restSet,
    isTodayActive: activeSet.has(todayISO),
    isTodayRest: restSet.has(todayISO),
    trackingEnabled: sk.trackingEnabled !== false,
    flameAnimationEnabled: sk.flameAnimationEnabled !== false,
    isActiveVisual: sk.trackingEnabled !== false && currentStreak > 0,
  };
}

function getUniqueActiveDates(state) {
  return new Set([...getUniqueActiveDatesFromWorkouts(state), ...getUniqueRestDates(state)]);
}
function countCategoryWorkouts(state, category) {
  return (state?.workouts || []).filter((w) => Array.isArray(w?.categories) && w.categories.includes(category)).length;
}

const getRarityStyle = (tier, isLight, theme) => {
  const accent = theme.tokens['--accent-primary'];
  const secondary = theme.tokens['--accent-secondary'];
  const base = {
    Common: { color: isLight ? '#475569' : '#94A3B8', bg: isLight ? 'rgba(71,85,105,0.1)' : 'rgba(148,163,184,0.14)', border: isLight ? 'rgba(71,85,105,0.34)' : 'rgba(148,163,184,0.36)' },
    Rare: { color: accent, bg: theme.tokens['--accent-soft'], border: theme.tokens['--accent-border'] },
    Epic: { color: secondary, bg: theme.tokens['--badge-soft'], border: isLight ? `${secondary}66` : `${secondary}88` },
    Legendary: { color: isLight ? '#B45309' : '#F59E0B', bg: theme.tokens['--warning-soft'], border: isLight ? 'rgba(180,83,9,0.44)' : 'rgba(245,158,11,0.6)' },
    Mythic: { color: isLight ? '#A21CAF' : '#E879F9', bg: isLight ? 'rgba(162,28,175,0.1)' : 'rgba(232,121,249,0.18)', border: isLight ? 'rgba(162,28,175,0.52)' : 'rgba(232,121,249,0.75)' },
  };
  return base[tier] || base.Common;
};

const ACHIEVEMENTS_20 = [
  { id: 'ach-01', name: 'FIRST AWAKENING', desc: 'Menyelesaikan sesi latihan pertama.', tier: 'Common', xp: 50, motif: 'eye', condition: (s) => (s.workouts || []).length >= 1, progress: (s) => [(s.workouts || []).length, 1] },
  { id: 'ach-02', name: 'FIRST STEP', desc: 'Mencatat latihan, kesehatan, atau pengukuran tubuh pertama.', tier: 'Common', xp: 30, motif: 'steps', condition: (s) => (s.workouts || []).length + (s.healthLogs || []).length + (s.measurements || []).length >= 1, progress: (s) => [(s.workouts || []).length + (s.healthLogs || []).length + (s.measurements || []).length, 1] },
  { id: 'ach-03', name: 'SEVEN DAY ATHLETE', desc: 'Aktif atau istirahat terencana selama 7 hari berbeda.', tier: 'Rare', xp: 120, motif: 'calendar', condition: (s) => getUniqueActiveDates(s).size >= 7, progress: (s) => [getUniqueActiveDates(s).size, 7] },
  { id: 'ach-04', name: 'CONSISTENCY MASTER', desc: 'Mencapai 15 sesi latihan tervalidasi.', tier: 'Epic', xp: 200, motif: 'crown', condition: (s) => (s.workouts || []).length >= 15, progress: (s) => [(s.workouts || []).length, 15] },
  { id: 'ach-05', name: 'WORKOUT WARRIOR', desc: 'Menyelesaikan 25 sesi latihan.', tier: 'Epic', xp: 250, motif: 'sword', condition: (s) => (s.workouts || []).length >= 25, progress: (s) => [(s.workouts || []).length, 25] },
  { id: 'ach-06', name: 'CHEST SPECIALIST', desc: 'Menyelesaikan 3 sesi kategori Chest.', tier: 'Rare', xp: 90, motif: 'shield', condition: (s) => countCategoryWorkouts(s, 'Chest') >= 3, progress: (s) => [countCategoryWorkouts(s, 'Chest'), 3] },
  { id: 'ach-07', name: 'BACK COMMANDER', desc: 'Menyelesaikan 3 sesi kategori Back.', tier: 'Rare', xp: 90, motif: 'wings', condition: (s) => countCategoryWorkouts(s, 'Back') >= 3, progress: (s) => [countCategoryWorkouts(s, 'Back'), 3] },
  { id: 'ach-08', name: 'SHOULDER GUARDIAN', desc: 'Menyelesaikan 3 sesi kategori Shoulder.', tier: 'Rare', xp: 90, motif: 'armor', condition: (s) => countCategoryWorkouts(s, 'Shoulder') >= 3, progress: (s) => [countCategoryWorkouts(s, 'Shoulder'), 3] },
  { id: 'ach-09', name: 'ARM MASTER', desc: 'Menyelesaikan 3 sesi kategori Arms.', tier: 'Rare', xp: 90, motif: 'bicep', condition: (s) => countCategoryWorkouts(s, 'Arms') >= 3, progress: (s) => [countCategoryWorkouts(s, 'Arms'), 3] },
  { id: 'ach-10', name: 'LEGENDARY LEGS', desc: 'Menyelesaikan 3 sesi kategori Legs.', tier: 'Rare', xp: 90, motif: 'stride', condition: (s) => countCategoryWorkouts(s, 'Legs') >= 3, progress: (s) => [countCategoryWorkouts(s, 'Legs'), 3] },
  { id: 'ach-11', name: 'CORE KEEPER', desc: 'Menyelesaikan 3 sesi kategori Core & Abs.', tier: 'Rare', xp: 90, motif: 'core', condition: (s) => countCategoryWorkouts(s, 'Core') >= 3, progress: (s) => [countCategoryWorkouts(s, 'Core'), 3] },
  { id: 'ach-12', name: 'CARDIO EXPLORER', desc: 'Menyelesaikan 3 sesi kategori Cardio.', tier: 'Rare', xp: 90, motif: 'bolt', condition: (s) => countCategoryWorkouts(s, 'Cardio') >= 3, progress: (s) => [countCategoryWorkouts(s, 'Cardio'), 3] },
  { id: 'ach-13', name: 'MOBILITY ADEPT', desc: 'Menyelesaikan 3 sesi kategori Mobility & Flexibility.', tier: 'Rare', xp: 90, motif: 'flex', condition: (s) => countCategoryWorkouts(s, 'Mobility') >= 3, progress: (s) => [countCategoryWorkouts(s, 'Mobility'), 3] },
  { id: 'ach-14', name: 'QUEST MASTER', desc: 'Mengklaim hadiah minimal 5 quest.', tier: 'Epic', xp: 180, motif: 'book', condition: (s) => Object.keys(s.claimedQuests || {}).length >= 5, progress: (s) => [Object.keys(s.claimedQuests || {}).length, 5] },
  { id: 'ach-15', name: 'DUNGEON EXPLORER', desc: 'Menyelesaikan minimal 2 dungeon.', tier: 'Epic', xp: 180, motif: 'portal', condition: (s) => (s.dungeonHistory || []).length >= 2, progress: (s) => [(s.dungeonHistory || []).length, 2] },
  { id: 'ach-16', name: 'RECOVERY GUARDIAN', desc: 'Menjaga 3 hari istirahat terencana.', tier: 'Rare', xp: 100, motif: 'crystal', condition: (s) => (s.restDays || []).length >= 3, progress: (s) => [(s.restDays || []).length, 3] },
  { id: 'ach-17', name: 'LEVEL 10 ATHLETE', desc: 'Mencapai Level 10 (C Rank).', tier: 'Epic', xp: 200, motif: 'lv10', rewardItem: 'frame-monarch', condition: (s) => PROGRESSION_CONFIG.getLevelFromExp(s.totalExp).level >= 10, progress: (s) => [PROGRESSION_CONFIG.getLevelFromExp(s.totalExp).level, 10] },
  { id: 'ach-18', name: 'LEVEL 25 ATHLETE', desc: 'Mencapai Level 25.', tier: 'Legendary', xp: 350, motif: 'lv25', condition: (s) => PROGRESSION_CONFIG.getLevelFromExp(s.totalExp).level >= 25, progress: (s) => [PROGRESSION_CONFIG.getLevelFromExp(s.totalExp).level, 25] },
  { id: 'ach-19', name: 'ELITE ATHLETE', desc: 'Mencapai Level 35 (S Rank).', tier: 'Legendary', xp: 500, motif: 'elite', condition: (s) => PROGRESSION_CONFIG.getLevelFromExp(s.totalExp).level >= 35, progress: (s) => [PROGRESSION_CONFIG.getLevelFromExp(s.totalExp).level, 35] },
  { id: 'ach-20', name: 'SHADOW MONARCH', desc: 'Puncak sistem gamifikasi (Level 75).', tier: 'Mythic', xp: 1000, motif: 'monarch', condition: (s) => PROGRESSION_CONFIG.getLevelFromExp(s.totalExp).level >= 75, progress: (s) => [PROGRESSION_CONFIG.getLevelFromExp(s.totalExp).level, 75] },
];

// ============================================================================
// 7. INITIAL STATE, SAFE MIGRATION (v6.8 -> v7.0) & PROGRESSION ENGINE
// ============================================================================
function createInitialState(name = 'Athlete', email = 'sandbox@mragym.local', passwordHash = '') {
  const today = formatDateInTimezone(new Date(), DEFAULT_TIMEZONE);
  return {
    version: 7.0,
    isAuthenticated: true,
    profile: {
      userId: `mra-u-${Date.now().toString(36)}`,
      name: (name || 'Athlete').trim() || 'Athlete',
      email: email || 'sandbox@mragym.local',
      passwordHash,
      bio: 'Berlatih konsisten, pulih cukup, berkembang sehat.',
      experienceLevel: 'Beginner',
      availableEquipment: ['Bodyweight', 'Dumbbell'],
      preferredMinutes: 30,
      avatarType: 'emblem',
      avatarDataUrl: '',
      createdAt: new Date().toISOString(),
    },
    brandLogoDataUrl: '',
    totalExp: 0,
    attributes: { Strength: 10, Endurance: 10, Agility: 10, Mobility: 10, Discipline: 10 },
    attributeLog: [],
    rankHistory: [{ rankId: 'F', rankName: 'F Rank', level: 1, date: new Date().toISOString() }],
    workouts: [],
    customTemplates: [],
    workoutPlans: [],
    customQuests: [],
    favoriteExercises: [],
    recentlyViewed: [],
    xpTransactions: [],
    manualQuestProgress: {},
    claimedQuests: {},
    restDays: [],
    dungeonProgress: {},
    dungeonHistory: [],
    unlockedAchievements: {},
    ownedItems: ['frame-default', 'title-novice', 'bg-default', 'theme-unlock-violet'],
    equipped: { frame: 'frame-default', title: 'title-novice', background: 'bg-default' },
    measurements: [],
    weightLogs: [],
    healthLogs: [],
    nutritionNotes: [],
    waterToday: { date: today, count: 0, personalTarget: 6 },
    aiHistory: [],
    streak: {
      trackingEnabled: true,
      flameAnimationEnabled: true,
      mode: 'daily',
      weeklyGoalDays: 3,
      timezone: DEFAULT_TIMEZONE,
      activeDates: [],
      restDates: [],
      currentStreak: 0,
      bestStreak: 0,
      totalActiveDays: 0,
      lastCalculatedDate: today,
      trackingPausedAt: null,
      trackingResumedAt: null,
      milestonesReached: [],
      notifications: {
        milestone: true,
        weeklyAchieved: true,
        weeklySummary: false,
        activityReminder: false,
      },
      notificationPermission: 'default',
    },
    settings: {
      themePreset: 'dark_blue',
      accentOverride: '',
      backgroundStyle: 'aura',
      unit: 'kg',
      uiDensity: 'comfortable',
      glowIntensity: 'Halus',
      animationIntensity: 'medium',
      enableAnimations: true,
      reducedMotion: false,
      textSize: 'normal',
      highContrast: false,
      soundEnabled: true,
      hapticsEnabled: true,
      defaultWorkoutDuration: 30,
      defaultRestSec: 60,
      workoutReminderText: 'Waktunya bergerak santai sesuai jadwalmu hari ini.',
      exerciseViewMode: 'grid',
      scheduleDays: ['Sen', 'Rab', 'Jum'],
      maskWeight: true,
      offlineMode: false,
      aiDataConsent: true,
      whatsNewSeenVersion: '',
      dashboardCards: {
        streak: true,
        progressRings: true,
        weeklyGoal: true,
        quests: true,
        bodySummary: true,
        roundChart: true,
        recovery: true,
        recentActivity: true,
        achievements: true,
        aiQuick: true,
        quickWorkouts: true,
        attributes: true,
      },
      notifications: {
        workout: true,
        quest: true,
        achievement: true,
        recovery: true,
      },
    },
  };
}

function mapLegacyAccentToTheme(accentColor) {
  if (accentColor === 'purple') return 'dark_purple';
  if (accentColor === 'emerald') return 'dark_green';
  if (accentColor === 'gold') return 'dark_orange';
  return 'dark_blue';
}

function mergeWithDefaults(parsed) {
  const base = createInitialState(parsed?.profile?.name || 'Athlete', parsed?.profile?.email || 'sandbox@mragym.local');
  if (!parsed || typeof parsed !== 'object') return base;

  const resolvedTheme =
    parsed?.settings?.themePreset && THEME_PRESETS[parsed.settings.themePreset]
      ? parsed.settings.themePreset
      : mapLegacyAccentToTheme(parsed?.settings?.accentColor);

  const legacyWeights = Array.isArray(parsed.weightLogs) ? parsed.weightLogs : [];
  const existingMeasurements = Array.isArray(parsed.measurements) ? parsed.measurements : [];
  const migratedMeasurements =
    existingMeasurements.length > 0
      ? existingMeasurements
      : legacyWeights.map((w) => ({
          id: w.id || `mig-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          date: toLocalISOFromStr(w.date),
          weightKg: Number(w.value) || '',
          heightCm: '', age: '', sex: '', waistCm: '', chestCm: '', armCm: '', thighCm: '',
          note: w.note || 'Dimigrasi dari log berat lama',
        }));

  const currentLv = PROGRESSION_CONFIG.getLevelFromExp(parsed.totalExp || 0).level;
  const currentRank = PROGRESSION_CONFIG.getRank(currentLv);
  const savedRankHistory = Array.isArray(parsed.rankHistory) && parsed.rankHistory.length > 0
    ? parsed.rankHistory
    : [{ rankId: currentRank.id, rankName: currentRank.name, level: currentLv, date: parsed?.profile?.createdAt || new Date().toISOString() }];

  const workoutsArr = Array.isArray(parsed.workouts) ? parsed.workouts : [];
  const restDaysArr = Array.isArray(parsed.restDays) ? parsed.restDays : [];
  const tz = parsed?.streak?.timezone || DEFAULT_TIMEZONE;
  const todayISO = formatDateInTimezone(new Date(), tz);

  const migratedActiveDates = Array.from(new Set([
    ...(Array.isArray(parsed?.streak?.activeDates) ? parsed.streak.activeDates : []),
    ...workoutsArr.filter((w) => w?.date && w.completed !== false).map((w) => toLocalISOFromStr(w.date, tz)),
  ])).sort();

  const migratedAnimIntensity =
    parsed?.settings?.animationIntensity ||
    (parsed?.settings?.enableAnimations === false ? 'off' : 'medium');

  const merged = {
    ...base,
    ...parsed,
    version: 7.0,
    profile: { ...base.profile, ...(parsed.profile || {}) },
    attributes: { ...base.attributes, ...(parsed.attributes || {}) },
    equipped: { ...base.equipped, ...(parsed.equipped || {}) },
    rankHistory: savedRankHistory,
    workouts: workoutsArr,
    customTemplates: Array.isArray(parsed.customTemplates) ? parsed.customTemplates : [],
    workoutPlans: Array.isArray(parsed.workoutPlans) ? parsed.workoutPlans : [],
    customQuests: Array.isArray(parsed.customQuests) ? parsed.customQuests : [],
    favoriteExercises: Array.isArray(parsed.favoriteExercises) ? parsed.favoriteExercises : [],
    recentlyViewed: Array.isArray(parsed.recentlyViewed) ? parsed.recentlyViewed : [],
    xpTransactions: Array.isArray(parsed.xpTransactions) ? parsed.xpTransactions : [],
    attributeLog: Array.isArray(parsed.attributeLog) ? parsed.attributeLog : [],
    restDays: restDaysArr,
    dungeonHistory: Array.isArray(parsed.dungeonHistory) ? parsed.dungeonHistory : [],
    dungeonProgress: parsed.dungeonProgress && typeof parsed.dungeonProgress === 'object' ? parsed.dungeonProgress : {},
    ownedItems: Array.isArray(parsed.ownedItems) ? Array.from(new Set([...base.ownedItems, ...parsed.ownedItems])) : base.ownedItems,
    measurements: migratedMeasurements,
    weightLogs: legacyWeights,
    healthLogs: Array.isArray(parsed.healthLogs) ? parsed.healthLogs : [],
    nutritionNotes: Array.isArray(parsed.nutritionNotes) ? parsed.nutritionNotes : [],
    waterToday: parsed.waterToday && parsed.waterToday.date === todayISO
      ? parsed.waterToday
      : { date: todayISO, count: 0, personalTarget: parsed?.waterToday?.personalTarget || 6 },
    aiHistory: Array.isArray(parsed.aiHistory) ? parsed.aiHistory : [],
    streak: {
      ...base.streak,
      ...(parsed.streak || {}),
      activeDates: migratedActiveDates,
      restDates: Array.from(new Set([...(parsed?.streak?.restDates || []), ...restDaysArr])).sort(),
      timezone: tz,
      lastCalculatedDate: todayISO,
      notifications: { ...base.streak.notifications, ...(parsed?.streak?.notifications || {}) },
    },
    settings: {
      ...base.settings,
      ...(parsed.settings || {}),
      themePreset: resolvedTheme,
      animationIntensity: migratedAnimIntensity,
      dashboardCards: { ...base.settings.dashboardCards, ...(parsed.settings?.dashboardCards || {}) },
      notifications: { ...base.settings.notifications, ...(parsed.settings?.notifications || {}) },
    },
  };

  const snap = computeStreakSnapshot(merged);
  merged.streak.currentStreak = snap.currentStreak;
  merged.streak.bestStreak = snap.bestStreak;
  merged.streak.totalActiveDays = snap.totalActiveDays;
  return merged;
}

function loadSavedState() {
  const guestRaw = safeStorageGet(GUEST_STORAGE_KEY);
  if (guestRaw) {
    try {
      const guestState = mergeWithDefaults(JSON.parse(guestRaw));
      const guestEmail = String(guestState?.profile?.email || '').toLowerCase();
      if (guestState?.profile?.isGuest || guestEmail === 'guest@mragym.local') {
        return { state: guestState, migratedFrom: null };
      }
    } catch { /* lanjutkan pemulihan */ }
  }

  const raw = safeStorageGet(STORAGE_KEY);
  if (raw) {
    try { return { state: mergeWithDefaults(JSON.parse(raw)), migratedFrom: null }; } catch { /* recover from retained legacy backup below */ }
  }

  for (const key of LEGACY_KEYS) {
    const legacyRaw = safeStorageGet(key);
    if (!legacyRaw) continue;
    try {
      const parsed = JSON.parse(legacyRaw);
      const migratedState = mergeWithDefaults(parsed);
      const backupKey = `${MIGRATION_BACKUP_PREFIX}${key}`;

      // Preserve the exact legacy payload once before writing the new schema.
      if (!safeStorageGet(backupKey)) safeStorageSet(backupKey, JSON.stringify({ sourceKey: key, backedUpAt: new Date().toISOString(), payload: legacyRaw }));

      const serialized = JSON.stringify(migratedState);
      safeStorageSet(STORAGE_KEY, serialized);
      const readBack = safeStorageGet(STORAGE_KEY);
      if (readBack) {
        const verified = JSON.parse(readBack);
        if (verified?.version === 7.0 && verified?.profile?.email === migratedState?.profile?.email) {
          return { state: migratedState, migratedFrom: key };
        }
      }
      // Storage may be unavailable/full. Keep the successfully parsed in-memory data.
      return { state: migratedState, migratedFrom: `${key} (loaded; storage write could not be verified)` };
    } catch { /* Try the next known legacy key without altering it. */ }
  }
  return { state: null, migratedFrom: null };
}

function applyExpAward(state, { sourceId, amount, label, attrDeltas = {} }) {
  const safeTx = Array.isArray(state.xpTransactions) ? state.xpTransactions : [];
  if (safeTx.some((t) => t.sourceId === sourceId)) {
    const curLv = PROGRESSION_CONFIG.getLevelFromExp(state.totalExp).level;
    return { nextState: state, awarded: false, leveledUp: false, rankPromoted: false, prevLevel: curLv, newLevel: curLv };
  }
  const prevLevel = PROGRESSION_CONFIG.getLevelFromExp(state.totalExp).level;
  const prevRank = PROGRESSION_CONFIG.getRank(prevLevel);
  const newTotalExp = Math.max(0, (Number(state.totalExp) || 0) + Math.max(0, Number(amount) || 0));
  const newLevel = PROGRESSION_CONFIG.getLevelFromExp(newTotalExp).level;
  const newRank = PROGRESSION_CONFIG.getRank(newLevel);

  const nextAttrs = { ...state.attributes };
  const newAttrLogs = [];
  Object.entries(attrDeltas).forEach(([k, val]) => {
    if (nextAttrs[k] !== undefined && val > 0) {
      nextAttrs[k] += val;
      newAttrLogs.push({ id: `${sourceId}-${k}-${Date.now()}`, attr: k, delta: val, label, date: new Date().toISOString() });
    }
  });

  const rankPromoted = newRank.id !== prevRank.id;
  const nextRankHistory = rankPromoted
    ? [{ rankId: newRank.id, rankName: newRank.name, level: newLevel, date: new Date().toISOString() }, ...(state.rankHistory || [])]
    : state.rankHistory || [];

  const nextState = {
    ...state,
    totalExp: newTotalExp,
    attributes: nextAttrs,
    rankHistory: nextRankHistory,
    attributeLog: [...newAttrLogs, ...(state.attributeLog || [])].slice(0, 100),
    xpTransactions: [
      { id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, sourceId, amount, label, timestamp: new Date().toISOString() },
      ...safeTx,
    ].slice(0, 250),
  };
  return { nextState, awarded: true, leveledUp: newLevel > prevLevel, rankPromoted, prevRank, newRank, prevLevel, newLevel };
}

function evaluateAchievementsAndRewards(state) {
  let updated = {
    ...state,
    unlockedAchievements: { ...(state.unlockedAchievements || {}) },
    ownedItems: [...(state.ownedItems || ['frame-default', 'title-novice', 'bg-default'])],
  };
  const newlyUnlocked = [];
  let leveledUpFromAch = false;
  let maxNewLevel = PROGRESSION_CONFIG.getLevelFromExp(updated.totalExp).level;

  for (let pass = 0; pass < 2; pass++) {
    let unlockedAny = false;
    for (const ach of ACHIEVEMENTS_20) {
      if (!updated.unlockedAchievements[ach.id] && ach.condition(updated)) {
        updated.unlockedAchievements[ach.id] = new Date().toISOString();
        newlyUnlocked.push(ach);
        unlockedAny = true;
        if (ach.rewardItem && !updated.ownedItems.includes(ach.rewardItem)) {
          updated.ownedItems.push(ach.rewardItem);
        }
        const expRes = applyExpAward(updated, {
          sourceId: `achievement:${ach.id}`,
          amount: ach.xp,
          label: `Achievement: ${ach.name}`,
          attrDeltas: {},
        });
        updated = expRes.nextState;
        if (expRes.leveledUp) {
          leveledUpFromAch = true;
          maxNewLevel = Math.max(maxNewLevel, expRes.newLevel);
        }
      }
    }
    if (!unlockedAny) break;
  }

  return { nextState: updated, newlyUnlocked, leveledUpFromAch, maxNewLevel };
}

function playUiTone(type = 'chime', enabled = true) {
  if (!enabled || typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    if (type === 'timer') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(660, ctx.currentTime);
      osc.frequency.setValueAtTime(880, ctx.currentTime + 0.14);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
      osc.start(); osc.stop(ctx.currentTime + 0.46);
    } else if (type === 'levelup') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(440, ctx.currentTime);
      osc.frequency.setValueAtTime(554, ctx.currentTime + 0.1);
      osc.frequency.setValueAtTime(659, ctx.currentTime + 0.2);
      osc.frequency.setValueAtTime(880, ctx.currentTime + 0.3);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.65);
      osc.start(); osc.stop(ctx.currentTime + 0.66);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, ctx.currentTime);
      gain.gain.setValueAtTime(0.04, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.14);
      osc.start(); osc.stop(ctx.currentTime + 0.15);
    }
    setTimeout(() => { try { ctx.close(); } catch { /* ignore */ } }, 800);
  } catch { /* ignore */ }
}

function triggerHaptic(ms = 18, enabled = true) {
  if (!enabled || typeof navigator === 'undefined' || !navigator.vibrate) return;
  try { navigator.vibrate(ms); } catch { /* ignore */ }
}

// ============================================================================
// 8. ERROR BOUNDARY
// ============================================================================
class AppErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || 'Terjadi kesalahan tidak terduga.' };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6" style={{ background: '#03060E', color: '#F8FAFC' }}>
          <div className="max-w-md w-full rounded-2xl p-6 text-center space-y-4 border border-rose-500/40" style={{ background: '#0A1222' }}>
            <AlertTriangle className="w-10 h-10 text-rose-500 mx-auto" />
            <h2 className="text-lg font-bold tracking-wide">Pemulihan Sistem {APP_NAME}</h2>
            <p className="text-xs opacity-75 leading-relaxed">{this.state.message}</p>
            <div className="flex gap-2 justify-center">
              <button onClick={() => window.location.reload()} className="px-4 py-2 rounded-xl bg-sky-500 text-white text-xs font-bold">Muat Ulang</button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// ============================================================================
// 9. MOTION HOOKS & REUSABLE PREMIUM UI PRIMITIVES
// ============================================================================
function useMotionConfig(settings) {
  const [osReduced, setOsReduced] = useState(false);
  useEffect(() => {
    try {
      const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      setOsReduced(mq.matches);
      const listener = (e) => setOsReduced(e.matches);
      mq.addEventListener?.('change', listener);
      return () => mq.removeEventListener?.('change', listener);
    } catch { return undefined; }
  }, []);
  const intensity = osReduced || settings?.reducedMotion || settings?.enableAnimations === false
    ? 'off'
    : (settings?.animationIntensity || 'medium');
  return {
    intensity,
    reducedMotion: intensity === 'off',
    speedFactor: intensity === 'high' ? 1.15 : intensity === 'low' ? 0.65 : 1,
  };
}

function useSmartScrollHeader() {
  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const lastY = useRef(0);
  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY || 0;
      setScrolled(y > 24);
      if (y > 130 && y > lastY.current + 14) setHidden(true);
      else if (y < lastY.current - 10 || y < 60) setHidden(false);
      lastY.current = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  return { hidden, scrolled };
}

function ScrollReveal({ children, delay = 0, reducedMotion = false, className = '' }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(reducedMotion);
  useEffect(() => {
    if (reducedMotion) { setVisible(true); return undefined; }
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') { setVisible(true); return undefined; }
    const fallback = setTimeout(() => setVisible(true), 280);
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) { setVisible(true); observer.unobserve(entry.target); }
        });
      },
      { threshold: 0.02 }
    );
    observer.observe(el);
    return () => { clearTimeout(fallback); observer.disconnect(); };
  }, [reducedMotion]);

  if (reducedMotion) return <div className={className}>{children}</div>;
  return (
    <div
      ref={ref}
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? 'translate3d(0,0,0)' : 'translate3d(0,12px,0)',
        transition: `opacity 0.4s cubic-bezier(0.22,1,0.36,1) ${delay}ms, transform 0.4s cubic-bezier(0.22,1,0.36,1) ${delay}ms`,
      }}
      className={className}
    >
      {children}
    </div>
  );
}

function CountUpValue({ value, suffix = '', duration = 560, reducedMotion = false }) {
  const target = Number(value) || 0;
  const [display, setDisplay] = useState(reducedMotion ? target : 0);
  useEffect(() => {
    if (reducedMotion) { setDisplay(target); return undefined; }
    let frameId;
    const startTime = performance.now();
    const tick = (now) => {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(target * eased));
      if (progress < 1) frameId = requestAnimationFrame(tick);
    };
    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [target, duration, reducedMotion]);
  return <span>{display.toLocaleString('id-ID')}{suffix}</span>;
}

function ToggleSwitch({ checked, onChange, label, sub = '' }) {
  return (
    <div className="flex items-center justify-between gap-3 p-3 rounded-xl mra-surface-sub">
      <div className="min-w-0">
        <div className="text-xs font-medium mra-text">{label}</div>
        {sub && <div className="text-[10px] mra-text-muted mt-0.5 leading-snug">{sub}</div>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={Boolean(checked)}
        onClick={() => onChange(!checked)}
        className="relative w-11 h-6 rounded-full shrink-0 transition-all duration-200 focus:outline-none cursor-pointer"
        style={{
          background: checked ? 'var(--accent-primary)' : 'var(--border-color)',
          boxShadow: checked ? '0 0 14px var(--glow-shadow)' : 'inset 0 1px 2px rgba(0,0,0,0.2)',
        }}
      >
        <span
          className="absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform duration-200"
          style={{ transform: checked ? 'translateX(20px)' : 'translateX(0)' }}
        />
      </button>
    </div>
  );
}

function ProgressRing({ pct = 0, size = 80, stroke = 7, color = 'var(--chart-primary)', label = '', sub = '', centerText = '', reducedMotion = false }) {
  const uid = useId().replace(/:/g, '');
  const clamped = Math.max(0, Math.min(100, Number(pct) || 0));
  const r = (size - stroke - 4) / 2;
  const circ = 2 * Math.PI * r;
  const [drawn, setDrawn] = useState(reducedMotion ? clamped : 0);
  useEffect(() => {
    if (reducedMotion) { setDrawn(clamped); return undefined; }
    const id = requestAnimationFrame(() => setDrawn(clamped));
    return () => cancelAnimationFrame(id);
  }, [clamped, reducedMotion]);
  return (
    <div className="flex flex-col items-center text-center group">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90 overflow-visible">
          <defs>
            <filter id={`rg-glow-${uid}`} x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="1.8" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--border-color)" strokeWidth={stroke} strokeOpacity="0.65" />
          <circle
            cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round"
            strokeDasharray={circ} strokeDashoffset={circ - (drawn / 100) * circ}
            filter={drawn > 0 ? `url(#rg-glow-${uid})` : undefined}
            style={{ transition: reducedMotion ? 'none' : 'stroke-dashoffset 0.8s cubic-bezier(0.22,1,0.36,1)' }}
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center font-display text-xs font-bold mra-text transition-transform duration-200 group-hover:scale-105">
          {centerText || `${Math.round(clamped)}%`}
        </div>
      </div>
      {label && <div className="text-[11px] font-semibold mt-1.5 mra-text">{label}</div>}
      {sub && <div className="text-[10px] mra-text-muted">{sub}</div>}
    </div>
  );
}

// Upgraded Fire Streak Icon with rising ember sparks
function StreakFlameIcon({ active = false, animated = true, size = 34, theme }) {
  const uid = useId().replace(/:/g, '');
  const flameA = theme?.tokens?.['--flame-a'] || '#F97316';
  const flameB = theme?.tokens?.['--flame-b'] || '#FACC15';
  const inactiveColor = theme?.isLight ? '#94A3B8' : '#475569';
  const showAnim = active && animated;
  return (
    <div className={`relative flex items-center justify-center shrink-0 ${showAnim ? 'mra-flame-glow' : ''}`} style={{ width: size, height: size }}>
      <svg viewBox="0 0 48 48" width={size} height={size} className={showAnim ? 'mra-flame-flicker' : ''} aria-label={active ? 'Streak Api Aktif' : 'Streak Api Redup'}>
        <defs>
          <linearGradient id={`fl-out-${uid}`} x1="24" y1="5" x2="24" y2="43" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={active ? flameB : inactiveColor} />
            <stop offset="58%" stopColor={active ? flameA : inactiveColor} />
            <stop offset="100%" stopColor={active ? '#DC2626' : '#334155'} />
          </linearGradient>
          <linearGradient id={`fl-in-${uid}`} x1="24" y1="18" x2="24" y2="41" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={active ? '#FEF9C3' : '#64748B'} />
            <stop offset="100%" stopColor={active ? flameA : inactiveColor} />
          </linearGradient>
        </defs>
        {showAnim && (
          <>
            <circle cx="17" cy="14" r="1.4" fill={flameB} className="mra-ember" />
            <circle cx="31" cy="12" r="1.2" fill={flameA} className="mra-ember" style={{ animationDelay: '0.55s' }} />
          </>
        )}
        <path
          d="M24 5 C24 5 35 15 35 26 C35 34.5 30 42 24 42 C18 42 13 34.5 13 26 C13 21 16 16 18 14 C18 17 20 19 21 19 C20 13 24 5 24 5 Z"
          fill={`url(#fl-out-${uid})`}
          opacity={active ? 1 : 0.42}
        />
        <path
          d="M24 19 C24 19 30.5 25.5 30.5 32 C30.5 37 27 40 24 40 C21 40 17.5 37 17.5 32 C17.5 27.5 21 23.5 24 19 Z"
          fill={`url(#fl-in-${uid})`}
          opacity={active ? 0.96 : 0.34}
        />
      </svg>
    </div>
  );
}

function AnimatedModal({ open, onClose, maxWidth = 'max-w-md', borderColor = 'var(--accent-border)', zIndexClass = 'z-[75]', children }) {
  const [mounted, setMounted] = useState(open);
  const [closing, setClosing] = useState(false);

  useEffect(() => {
    if (open) { setMounted(true); setClosing(false); }
    else if (mounted) {
      setClosing(true);
      const t = setTimeout(() => { setMounted(false); setClosing(false); }, 180);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [open, mounted]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') onClose?.(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!mounted) return null;
  return (
    <div
      className={`fixed inset-0 ${zIndexClass} flex items-center justify-center p-3 sm:p-5 backdrop-blur-md ${closing ? 'mra-modal-bg-out' : 'mra-modal-bg-in'}`}
      style={{ background: 'var(--modal-overlay)' }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`w-full ${maxWidth} rounded-3xl p-4 sm:p-6 mra-modal ${closing ? 'mra-modal-panel-out' : 'mra-modal-panel-in'}`}
        style={{ border: `1.5px solid ${borderColor}` }}
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>
  );
}

function SafeImage({ src, alt, fallback, className = '', style }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => { setFailed(false); }, [src]);
  if (!src || failed) return fallback;
  return <img src={src} alt={alt} style={style} loading="lazy" onError={() => setFailed(true)} className={className} />;
}

// ============================================================================
// 10. PRESERVED VISUAL SYSTEM + v7.0 COACH CONTROLS: LOGO, RANK EMBLEM, CYBER-ANATOMICAL ILLUSTRATIONS
// ============================================================================
function MraGymLogo({ size = 40, customLogoUrl = '', animated = false, theme }) {
  const uid = useId().replace(/:/g, '');
  const t = theme?.tokens || THEME_PRESETS.dark_blue.tokens;
  return (
    <SafeImage
      src={customLogoUrl}
      alt="MRA GYM Logo"
      style={{ width: size, height: size }}
      className={`object-contain rounded-xl shrink-0 ${animated ? 'mra-logo-enter' : ''}`}
      fallback={
        <svg width={size} height={size} viewBox="0 0 88 88" fill="none" className={`shrink-0 ${animated ? 'mra-logo-enter' : ''}`} aria-label="MRA GYM Official Logo v7.0">
          <defs>
            <linearGradient id={`mg-e-${uid}`} x1="8" y1="6" x2="80" y2="82" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor={t['--accent-primary']} />
              <stop offset="50%" stopColor={t['--text-primary']} />
              <stop offset="100%" stopColor={t['--accent-secondary']} />
            </linearGradient>
            <linearGradient id={`mg-bg-${uid}`} x1="44" y1="4" x2="44" y2="84" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor={t['--card-background-alt']} />
              <stop offset="100%" stopColor={t['--background']} />
            </linearGradient>
            <radialGradient id={`mg-core-${uid}`} cx="50%" cy="48%" r="48%">
              <stop offset="0%" stopColor={t['--accent-primary']} stopOpacity="0.32" />
              <stop offset="100%" stopColor={t['--background']} stopOpacity="0" />
            </radialGradient>
          </defs>
          {/* Futuristic Chamfered Shield */}
          <path d="M44 4 L77 18 V44 C77 63 61 75 44 83 C27 75 11 63 11 44 V18 Z" fill={`url(#mg-bg-${uid})`} stroke={`url(#mg-e-${uid})`} strokeWidth="3" />
          <path d="M44 9 L71 21 V43 C71 58.5 58 69 44 76 C30 69 17 58.5 17 43 V21 Z" fill={`url(#mg-core-${uid})`} stroke={t['--accent-primary']} strokeOpacity="0.35" strokeWidth="1.2" />
          {/* Precision Top Barbell Bar */}
          <rect x="28" y="21.5" width="32" height="3.8" rx="1.9" fill={`url(#mg-e-${uid})`} />
          <rect x="21" y="16.5" width="6.5" height="13.8" rx="2.2" fill={t['--accent-primary']} />
          <rect x="60.5" y="16.5" width="6.5" height="13.8" rx="2.2" fill={t['--accent-secondary']} />
          {/* Geometric High-Impact M */}
          <path d="M24 58 V35 L35 49 L44 37 L53 49 L64 35 V58" stroke={t['--text-primary']} strokeWidth="4.8" strokeLinecap="round" strokeLinejoin="round" />
          {/* Power Chevron Core */}
          <path d="M35 63 L44 54.5 L53 63" stroke={t['--accent-primary']} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      }
    />
  );
}

function RankEmblem({ rankId = 'F', size = 48 }) {
  const uid = useId().replace(/:/g, '');
  const meta = PROGRESSION_CONFIG.ranks.find((r) => r.id === rankId) || PROGRESSION_CONFIG.ranks[0];
  const tierIndex = PROGRESSION_CONFIG.ranks.findIndex((r) => r.id === meta.id);
  const showWings = tierIndex >= 4;
  const showCrown = tierIndex >= 7;
  const showHalo = tierIndex >= 6;
  const isMonarch = meta.id === 'SM';

  return (
    <svg width={size} height={size} viewBox="0 0 88 88" fill="none" aria-label={meta.name} className="shrink-0">
      <defs>
        <linearGradient id={`rk-g-${uid}`} x1="12" y1="8" x2="76" y2="80" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={meta.color} />
          <stop offset="100%" stopColor={meta.rim} />
        </linearGradient>
        <radialGradient id={`rk-r-${uid}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={meta.color} stopOpacity={isMonarch ? 0.58 : 0.34} />
          <stop offset="100%" stopColor={meta.rim} stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="44" cy="44" r="42" fill={`url(#rk-r-${uid})`} />
      {showHalo && <circle cx="44" cy="44" r="35.5" stroke={`url(#rk-g-${uid})`} strokeWidth="1.5" strokeDasharray={isMonarch ? '4 3' : '8 5'} />}
      {showWings && (
        <>
          <path d="M18 46 L5 29 L17 34 L10 21 L25 32 Z" fill={`url(#rk-g-${uid})`} fillOpacity="0.86" />
          <path d="M70 46 L83 29 L71 34 L78 21 L63 32 Z" fill={`url(#rk-g-${uid})`} fillOpacity="0.86" />
        </>
      )}
      <polygon
        points={tierIndex >= 5 ? '44,9 73,25.5 73,62.5 44,79 15,62.5 15,25.5' : '44,11 71,30 62,71 26,71 17,30'}
        fill="#0B1120" stroke={`url(#rk-g-${uid})`} strokeWidth={tierIndex >= 6 ? '3.3' : '2.5'}
      />
      <polygon
        points={tierIndex >= 5 ? '44,16 66.5,29.5 66.5,58.5 44,72 21.5,58.5 21.5,29.5' : '44,18.5 63.5,33 56.5,64.5 31.5,64.5 24.5,33'}
        fill={`url(#rk-g-${uid})`} fillOpacity="0.2" stroke={meta.color} strokeOpacity="0.5" strokeWidth="1"
      />
      {showCrown && <path d="M32 28 L35 19 L40 24 L44 14.5 L48 24 L53 19 L56 28 Z" fill={`url(#rk-g-${uid})`} />}
      {isMonarch ? (
        <>
          <polygon points="44,29 57,44 44,65 31,44" fill={`url(#rk-g-${uid})`} stroke="#F8FAFC" strokeWidth="1.2" />
          <polygon points="44,35 50.5,44 44,54.5 37.5,44" fill="#F8FAFC" fillOpacity="0.86" />
        </>
      ) : (
        <text x="44" y={meta.id.length >= 3 ? '50' : '52'} textAnchor="middle" fill="#F8FAFC" fontSize={meta.id.length >= 3 ? '15' : meta.id.length === 2 ? '19' : '24'} fontWeight="900" fontFamily="Orbitron, sans-serif">
          {meta.id}
        </text>
      )}
    </svg>
  );
}

// Upgraded v6.8 Cyber-Anatomical 3D Studio Vector Demonstration (Unmistakable poses, glow joints, perspective stage!)
function ExerciseIllustration({ category = 'Chest', illusType = 'bench_press', equipment = 'Bodyweight', compact = false, theme, phase = 2, animated = false }) {
  const uid = useId().replace(/:/g, '');
  const isLight = Boolean(theme?.isLight);
  const bgTop = isLight ? '#E7F0FA' : '#0D1B35';
  const bgMid = isLight ? '#F2F6FC' : '#071122';
  const bgBot = isLight ? '#FFFFFF' : '#030711';
  const skinBase = isLight ? '#475569' : '#94A3B8';
  const skinLite = isLight ? '#64748B' : '#CBD5E1';
  const skinShade = isLight ? '#1E293B' : '#334155';
  const metalCol = isLight ? '#475569' : '#E2E8F0';
  const primary = theme?.tokens?.['--accent-primary'] || '#00D4FF';
  const secondary = theme?.tokens?.['--accent-secondary'] || '#8B5CF6';
  const gridCol = isLight ? 'rgba(15,23,42,0.08)' : 'rgba(148,163,184,0.14)';

  const p = phase === 0 ? 0 : phase === 1 ? 0.55 : 1;

  // Joint glowing marker helper
  const Joint = ({ cx, cy, r = 2.6, col = primary }) => (
    <circle cx={cx} cy={cy} r={r} fill={col} stroke={isLight ? '#FFFFFF' : '#030711'} strokeWidth="0.9" />
  );

  // Studio weight plate / dumbbell helper
  const DumbbellHead = ({ x, y, r = 5 }) => (
    <g>
      <circle cx={x} cy={y} r={r} fill={secondary} stroke={metalCol} strokeWidth="1" />
      <circle cx={x} cy={y} r={r * 0.4} fill={metalCol} />
    </g>
  );

  const renderMannequinPose = () => {
    switch (illusType) {
      case 'bench_press':
      case 'incline_press':
      case 'decline_press': {
        const tilt = illusType === 'incline_press' ? -15 : illusType === 'decline_press' ? 10 : 0;
        const barY = 44 - p * 25;
        return (
          <g transform={`rotate(${tilt} 100 68)`}>
            {/* Bench frame with cushion */}
            <rect x="34" y="70" width="120" height="8" rx="4" fill={skinShade} />
            <rect x="36" y="70" width="116" height="2.4" rx="1.2" fill={primary} fillOpacity="0.45" />
            <rect x="52" y="78" width="8" height="16" rx="2" fill={skinShade} />
            <rect x="130" y="78" width="8" height="16" rx="2" fill={skinShade} />
            {/* Head + Torso + Chest glow */}
            <circle cx="52" cy="58" r="8.5" fill={`url(#man-${uid})`} />
            <path d="M60 55 L116 54 Q122 61 114 70 L60 69 Z" fill={`url(#man-${uid})`} />
            <ellipse cx="86" cy="59" rx="16" ry="7.2" fill={`url(#mus-${uid})`} opacity={0.6 + p * 0.38} />
            {/* Legs firmly planted */}
            <path d="M114 64 L145 66 L154 90" stroke={`url(#man-${uid})`} strokeWidth="8.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <Joint cx={114} cy={64} col={secondary} />
            <Joint cx={145} cy={66} col={skinLite} r={2.2} />
            {/* Arms pressing barbell/dumbbell */}
            <line x1="84" y1="56" x2="84" y2={barY} stroke={`url(#man-${uid})`} strokeWidth="6.8" strokeLinecap="round" />
            <Joint cx={84} cy={barY} />
            <rect x="61" y={barY - 2.6} width="46" height="5.2" rx="2.5" fill={metalCol} />
            <rect x="58" y={barY - (equipment === 'Dumbbell' ? 7 : 11)} width="6.5" height={equipment === 'Dumbbell' ? 14 : 22} rx="2" fill={secondary} />
            <rect x="103.5" y={barY - (equipment === 'Dumbbell' ? 7 : 11)} width="6.5" height={equipment === 'Dumbbell' ? 14 : 22} rx="2" fill={secondary} />
            <path d="M134 50 V22 M129 28 L134 21 L139 28" stroke={primary} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        );
      }
      case 'pushup':
      case 'incline_pushup':
      case 'decline_pushup':
      case 'diamond_pushup': {
        const dropY = (1 - p) * 14;
        const isIncline = illusType === 'incline_pushup';
        const isDecline = illusType === 'decline_pushup';
        const isDiamond = illusType === 'diamond_pushup';
        const footY = isDecline ? 66 : 86;
        const handY = isIncline ? 66 : 86;
        const handX = 136;
        const headY = (isIncline ? 30 : isDecline ? 48 : 42) + dropY;
        const hipY = (isIncline ? 54 : isDecline ? 62 : 66) + dropY * 0.55;
        return (
          <g>
            {/* Optional elevated box for incline / decline */}
            {isIncline && <rect x="122" y="67" width="38" height="24" rx="4" fill={skinShade} fillOpacity="0.82" stroke={primary} strokeOpacity="0.4" strokeWidth="1" />}
            {isDecline && <rect x="30" y="67" width="36" height="24" rx="4" fill={skinShade} fillOpacity="0.82" stroke={secondary} strokeOpacity="0.4" strokeWidth="1" />}
            {/* Body line straight & athletic */}
            <line x1="48" y1={footY} x2="88" y2={hipY} stroke={`url(#man-${uid})`} strokeWidth="8.2" strokeLinecap="round" />
            <line x1="88" y1={hipY} x2="136" y2={headY + 9} stroke={`url(#man-${uid})`} strokeWidth="12.5" strokeLinecap="round" />
            {/* Chest & Core Muscle Glow */}
            <ellipse cx="122" cy={headY + 13} rx="12" ry="6.5" transform={`rotate(-14 122 ${headY + 13})`} fill={`url(#mus-${uid})`} opacity={0.62 + p * 0.38} />
            <ellipse cx="97" cy={hipY - 3} rx="10" ry="4.5" transform={`rotate(-16 97 ${hipY - 3})`} fill={secondary} fillOpacity="0.55" />
            {/* Head */}
            <circle cx="147" cy={headY} r="8.2" fill={`url(#man-${uid})`} />
            {/* Bent/Straight Arm */}
            <path d={`M132 ${headY + 9} L${handX + (1 - p) * (isDiamond ? 4 : 11)} ${(headY + handY) / 2 + 2} L${handX} ${handY}`} stroke={`url(#man-${uid})`} strokeWidth="6.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            <Joint cx={132} cy={headY + 9} />
            <Joint cx={handX} cy={handY} col={isDiamond ? secondary : primary} r={isDiamond ? 3.8 : 2.6} />
            {isDiamond && <polygon points="136,80 142,86 136,92 130,86" fill="none" stroke={primary} strokeWidth="1.5" />}
            {/* Vertical Push Motion Arrow */}
            <path d="M168 74 V38 M163 44 L168 37 L173 44" stroke={primary} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M163 68 L168 75 L173 68" stroke={secondary} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" opacity="0.7" />
          </g>
        );
      }
      case 'plank':
      case 'side_plank':
      case 'mountain_climber':
      case 'bird_dog': {
        const isSide = illusType === 'side_plank';
        const isClimb = illusType === 'mountain_climber';
        const isBird = illusType === 'bird_dog';
        return (
          <g>
            <rect x="26" y="88" width="148" height="4.5" rx="2.2" fill={primary} fillOpacity="0.22" />
            <circle cx="146" cy={isBird ? 44 : 52} r="8.2" fill={`url(#man-${uid})`} />
            <line x1="138" y1={isBird ? 50 : 58} x2="84" y2={isBird ? 60 : 68} stroke={`url(#man-${uid})`} strokeWidth="12.5" strokeLinecap="round" />
            <ellipse cx="112" cy={isBird ? 56 : 63} rx="18" ry="6.2" transform={`rotate(${isBird ? -10 : -11} 112 ${isBird ? 56 : 63})`} fill={`url(#mus-${uid})`} opacity="0.88" />
            {/* Forearms or straight arms */}
            {isBird ? (
              <>
                <line x1="130" y1="53" x2="130" y2="87" stroke={skinBase} strokeWidth="6" strokeLinecap="round" />
                <line x1="88" y1="62" x2="88" y2="87" stroke={skinBase} strokeWidth="6.5" strokeLinecap="round" />
                <line x1="136" y1="52" x2={156 + p * 20} y2={46 - p * 6} stroke={primary} strokeWidth="5.8" strokeLinecap="round" />
                <line x1="84" y1="60" x2={58 - p * 20} y2={58 - p * 7} stroke={secondary} strokeWidth="5.8" strokeLinecap="round" />
                <Joint cx={156 + p * 20} cy={46 - p * 6} />
                <Joint cx={58 - p * 20} cy={58 - p * 7} col={secondary} />
              </>
            ) : isClimb ? (
              <>
                <line x1="134" y1="60" x2="138" y2="87" stroke={`url(#man-${uid})`} strokeWidth="6.4" strokeLinecap="round" />
                <path d={`M84 68 L${106 + p * 16} ${75 - p * 10} L${96 + p * 14} 87`} stroke={primary} strokeWidth="7.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                <line x1="84" y1="68" x2="46" y2="87" stroke={skinBase} strokeWidth="6.8" strokeLinecap="round" />
              </>
            ) : (
              <>
                <line x1="84" y1="68" x2="46" y2="87" stroke={skinBase} strokeWidth="7.5" strokeLinecap="round" />
                <path d={isSide ? 'M134 58 L134 86 L150 86' : 'M134 60 L132 86 L148 86'} stroke={`url(#man-${uid})`} strokeWidth="6.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                {isSide && <line x1="132" y1="58" x2="132" y2="28" stroke={secondary} strokeWidth="5" strokeLinecap="round" />}
              </>
            )}
            <Joint cx={134} cy={isBird ? 52 : 58} />
          </g>
        );
      }
      case 'fly':
      case 'cable_fly': {
        const handSpread = 36 - p * 24;
        return (
          <g>
            <circle cx="100" cy="22" r="8.8" fill={`url(#man-${uid})`} />
            <path d="M83 34 Q100 31 117 34 L112 73 Q100 77 88 73 Z" fill={`url(#man-${uid})`} />
            <ellipse cx="92.5" cy="46" rx="7.8" ry="6.6" fill={`url(#mus-${uid})`} opacity={0.55 + p * 0.4} />
            <ellipse cx="107.5" cy="46" rx="7.8" ry="6.6" fill={`url(#mus-${uid})`} opacity={0.55 + p * 0.4} />
            {illusType === 'cable_fly' && (
              <>
                <rect x="14" y="18" width="6" height="72" rx="2" fill={skinShade} />
                <rect x="180" y="18" width="6" height="72" rx="2" fill={skinShade} />
                <line x1="20" y1="38" x2={100 - handSpread} y2="52" stroke={metalCol} strokeOpacity="0.6" strokeWidth="1.5" strokeDasharray="3 3" />
                <line x1="180" y1="38" x2={100 + handSpread} y2="52" stroke={metalCol} strokeOpacity="0.6" strokeWidth="1.5" strokeDasharray="3 3" />
              </>
            )}
            <path d={`M83 38 Q${82 - handSpread * 0.55} 50 ${100 - handSpread} 52`} stroke={`url(#man-${uid})`} strokeWidth="6.4" fill="none" strokeLinecap="round" />
            <path d={`M117 38 Q${118 + handSpread * 0.55} 50 ${100 + handSpread} 52`} stroke={`url(#man-${uid})`} strokeWidth="6.4" fill="none" strokeLinecap="round" />
            <DumbbellHead x={100 - handSpread} y={52} r={4.8} />
            <DumbbellHead x={100 + handSpread} y={52} r={4.8} />
            <line x1="92" y1="73" x2="87" y2="92" stroke={skinShade} strokeWidth="7" strokeLinecap="round" />
            <line x1="108" y1="73" x2="113" y2="92" stroke={skinShade} strokeWidth="7" strokeLinecap="round" />
            <path d="M52 70 Q76 76 90 64 M84 63 L91 63 L90 69" stroke={primary} strokeWidth="2.1" fill="none" strokeLinecap="round" />
            <path d="M148 70 Q124 76 110 64 M116 63 L109 63 L110 69" stroke={primary} strokeWidth="2.1" fill="none" strokeLinecap="round" />
          </g>
        );
      }
      case 'pulldown':
      case 'pullup': {
        const barDrop = illusType === 'pulldown' ? p * 24 : 0;
        const bodyLift = illusType === 'pullup' ? p * 18 : 0;
        return (
          <g>
            {illusType === 'pulldown' ? (
              <line x1="100" y1="2" x2="100" y2={16 + barDrop} stroke={metalCol} strokeWidth="2" strokeDasharray="3 2" />
            ) : (
              <rect x="34" y="14" width="132" height="5" rx="2.5" fill={skinShade} />
            )}
            <line x1="56" y1={16 + barDrop} x2="144" y2={16 + barDrop} stroke={secondary} strokeWidth="5.4" strokeLinecap="round" />
            <g transform={`translate(0, ${-bodyLift})`}>
              <circle cx="100" cy="44" r="8.5" fill={`url(#man-${uid})`} />
              <path d="M82 55 L118 55 L111 86 L89 86 Z" fill={`url(#man-${uid})`} />
              <path d="M85 58 L100 73 L115 58" stroke={primary} strokeWidth="7" strokeLinecap="round" fill="none" />
              <path d={`M85 56 L68 ${38 + barDrop * 0.55} L68 ${18 + barDrop}`} stroke={`url(#man-${uid})`} strokeWidth="6.4" fill="none" strokeLinecap="round" />
              <path d={`M115 56 L132 ${38 + barDrop * 0.55} L132 ${18 + barDrop}`} stroke={`url(#man-${uid})`} strokeWidth="6.4" fill="none" strokeLinecap="round" />
              <Joint cx={68} cy={18 + barDrop} />
              <Joint cx={132} cy={18 + barDrop} />
            </g>
            <path d="M158 24 V52 M153 46 L158 53 L163 46" stroke={primary} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        );
      }
      case 'row':
      case 'back_ext': {
        const pullBack = p * 17;
        return (
          <g>
            <circle cx="122" cy="34" r="8.4" fill={`url(#man-${uid})`} />
            <line x1="116" y1="43" x2="78" y2="62" stroke={`url(#man-${uid})`} strokeWidth="13" strokeLinecap="round" />
            <ellipse cx="98" cy="53" rx="15" ry="7.2" transform="rotate(-25 98 53)" fill={`url(#mus-${uid})`} opacity={0.62 + p * 0.35} />
            <line x1="78" y1="62" x2="66" y2="91" stroke={skinBase} strokeWidth="8" strokeLinecap="round" />
            <path d={`M108 49 L${116 - pullBack * 0.35} 62 L${108 - pullBack} ${68 - p * 10}`} stroke={`url(#man-${uid})`} strokeWidth="6.4" fill="none" strokeLinecap="round" />
            <DumbbellHead x={108 - pullBack} y={70 - p * 10} r={5.4} />
            <path d="M152 63 H122 M128 58 L121 63 L128 68" stroke={primary} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        );
      }
      case 'overhead_press':
      case 'shrug': {
        const liftY = 34 - p * 22;
        return (
          <g>
            <circle cx="100" cy="40" r="8.5" fill={`url(#man-${uid})`} />
            <path d="M83 52 L117 52 L112 86 L88 86 Z" fill={`url(#man-${uid})`} />
            <circle cx="83" cy="54" r="7.2" fill={`url(#mus-${uid})`} />
            <circle cx="117" cy="54" r="7.2" fill={`url(#mus-${uid})`} />
            <line x1="83" y1="52" x2="79" y2={liftY} stroke={`url(#man-${uid})`} strokeWidth="6.4" strokeLinecap="round" />
            <line x1="117" y1="52" x2="121" y2={liftY} stroke={`url(#man-${uid})`} strokeWidth="6.4" strokeLinecap="round" />
            <rect x="66" y={liftY - 4} width="24" height="7" rx="2.8" fill={secondary} stroke={metalCol} strokeWidth="0.9" />
            <rect x="110" y={liftY - 4} width="24" height="7" rx="2.8" fill={secondary} stroke={metalCol} strokeWidth="0.9" />
            <path d="M150 48 V18 M145 24 L150 17 L155 24" stroke={primary} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        );
      }
      case 'lateral_raise':
      case 'front_raise':
      case 'rear_delt': {
        const armY = 72 - p * 32;
        const armX = 76 - p * 32;
        return (
          <g>
            <circle cx="100" cy="25" r="8.6" fill={`url(#man-${uid})`} />
            <path d="M83 37 L117 37 L112 82 L88 82 Z" fill={`url(#man-${uid})`} />
            <circle cx="83" cy="40" r="7.4" fill={`url(#mus-${uid})`} />
            <circle cx="117" cy="40" r="7.4" fill={`url(#mus-${uid})`} />
            <line x1="83" y1="40" x2={armX} y2={armY} stroke={`url(#man-${uid})`} strokeWidth="6.4" strokeLinecap="round" />
            <line x1="117" y1="40" x2={200 - armX} y2={armY} stroke={`url(#man-${uid})`} strokeWidth="6.4" strokeLinecap="round" />
            <DumbbellHead x={armX} y={armY} r={5.4} />
            <DumbbellHead x={200 - armX} y={armY} r={5.4} />
            <path d="M52 70 Q40 60 40 48 M36 53 L40 47 L44 53" stroke={primary} strokeWidth="2.1" fill="none" strokeLinecap="round" />
            <path d="M148 70 Q160 60 160 48 M156 53 L160 47 L164 53" stroke={primary} strokeWidth="2.1" fill="none" strokeLinecap="round" />
          </g>
        );
      }
      case 'curl':
      case 'tricep_pushdown':
      case 'tricep_overhead':
      case 'kickback':
      case 'dip': {
        if (illusType === 'dip') {
          const drop = (1 - p) * 14;
          return (
            <g>
              <rect x="44" y="62" width="38" height="29" rx="4" fill={skinShade} />
              <circle cx="102" cy={26 + drop * 0.6} r="8.2" fill={`url(#man-${uid})`} />
              <line x1="98" y1={35 + drop * 0.6} x2="94" y2={62 + drop * 0.4} stroke={`url(#man-${uid})`} strokeWidth="11.5" strokeLinecap="round" />
              <path d={`M96 ${40 + drop * 0.5} L76 ${48 + drop * 0.4} L76 62`} stroke={primary} strokeWidth="6.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
              <path d={`M94 ${62 + drop * 0.4} L124 ${66 + drop * 0.3} L144 90`} stroke={`url(#man-${uid})`} strokeWidth="7.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
              <Joint cx={76} cy={62} col={secondary} />
              <path d="M158 34 V62 M153 56 L158 63 L163 56" stroke={primary} strokeWidth="2.2" strokeLinecap="round" />
            </g>
          );
        }
        const angle = illusType === 'tricep_pushdown' ? (44 + p * 30) : (78 - p * 42);
        const hx = illusType === 'tricep_pushdown' ? (122 + p * 6) : (116 + (1 - p) * 6);
        return (
          <g>
            {illusType === 'tricep_pushdown' && <line x1="126" y1="2" x2={hx} y2={angle} stroke={metalCol} strokeWidth="1.6" strokeDasharray="3 2" />}
            <circle cx="92" cy="24" r="8.5" fill={`url(#man-${uid})`} />
            <path d="M80 36 L104 36 L102 72 L82 72 Z" fill={`url(#man-${uid})`} />
            <line x1="87" y1="72" x2="82" y2="92" stroke={skinShade} strokeWidth="7" strokeLinecap="round" />
            <line x1="97" y1="72" x2="104" y2="92" stroke={skinShade} strokeWidth="7" strokeLinecap="round" />
            <ellipse cx="104" cy="48" rx="6.8" ry="11.5" fill={`url(#mus-${uid})`} />
            {illusType === 'tricep_overhead' ? (
              <>
                <path d={`M100 38 L108 16 L${120 + (1 - p) * 6} ${18 + (1 - p) * 18}`} stroke={`url(#man-${uid})`} strokeWidth="6.4" fill="none" strokeLinecap="round" />
                <DumbbellHead x={120 + (1 - p) * 6} y={18 + (1 - p) * 18} r={5.4} />
              </>
            ) : (
              <>
                <path d={`M102 40 L106 58 L${hx} ${angle}`} stroke={`url(#man-${uid})`} strokeWidth="6.4" fill="none" strokeLinecap="round" />
                <DumbbellHead x={hx} y={angle} r={5.4} />
              </>
            )}
            <path d={illusType === 'tricep_pushdown' ? 'M152 34 V68 M147 62 L152 69 L157 62' : 'M148 68 Q158 50 148 34 M143 39 L148 33 L153 39'} stroke={primary} strokeWidth="2.2" fill="none" strokeLinecap="round" />
          </g>
        );
      }
      case 'squat':
      case 'leg_press':
      case 'leg_ext':
      case 'leg_curl':
      case 'calf_raise': {
        const drop = p * 22;
        return (
          <g>
            <circle cx={104 + drop * 0.25} cy={22 + drop * 0.65} r="8.5" fill={`url(#man-${uid})`} />
            <line x1={102 + drop * 0.25} y1={32 + drop * 0.65} x2={98 - drop * 0.6} y2={58 + drop * 0.35} stroke={`url(#man-${uid})`} strokeWidth="12.5" strokeLinecap="round" />
            <line x1={98 - drop * 0.6} y1={58 + drop * 0.35} x2={108 + drop * 0.45} y2={70 - drop * 0.1} stroke={primary} strokeWidth="10" strokeLinecap="round" />
            <line x1={108 + drop * 0.45} y1={70 - drop * 0.1} x2="106" y2="91" stroke={skinBase} strokeWidth="7.8" strokeLinecap="round" />
            <Joint cx={98 - drop * 0.6} cy={58 + drop * 0.35} col={secondary} />
            <Joint cx={108 + drop * 0.45} cy={70 - drop * 0.1} />
            <line x1={102 + drop * 0.25} y1={38 + drop * 0.6} x2={126 + drop * 0.5} y2={46 + drop * 0.3} stroke={`url(#man-${uid})`} strokeWidth="5.6" strokeLinecap="round" />
            <path d="M156 26 V60 M151 54 L156 61 L161 54" stroke={primary} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        );
      }
      case 'lunge':
      case 'rdl':
      case 'glute_bridge': {
        if (illusType === 'glute_bridge') {
          const hipLift = p * 26;
          return (
            <g>
              <rect x="24" y="88" width="152" height="4" rx="2" fill={primary} fillOpacity="0.22" />
              <circle cx="52" cy="79" r="8" fill={`url(#man-${uid})`} />
              <line x1="60" y1="81" x2="106" y2={81 - hipLift} stroke={`url(#man-${uid})`} strokeWidth="11.5" strokeLinecap="round" />
              <circle cx="104" cy={80 - hipLift} r="9" fill={`url(#mus-${uid})`} />
              <line x1="106" y1={81 - hipLift} x2="136" y2="62" stroke={`url(#man-${uid})`} strokeWidth="8.5" strokeLinecap="round" />
              <line x1="136" y1="62" x2="140" y2="89" stroke={skinBase} strokeWidth="7" strokeLinecap="round" />
              <path d="M104 42 V20 M99 26 L104 19 L109 26" stroke={primary} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          );
        }
        const dip = p * 14;
        return (
          <g>
            <circle cx="102" cy={22 + dip * 0.6} r="8.5" fill={`url(#man-${uid})`} />
            <line x1="102" y1={32 + dip * 0.6} x2="98" y2={58 + dip * 0.5} stroke={`url(#man-${uid})`} strokeWidth="11.5" strokeLinecap="round" />
            <line x1="98" y1={58 + dip * 0.5} x2="128" y2={66 + dip * 0.3} stroke={primary} strokeWidth="9.2" strokeLinecap="round" />
            <line x1="128" y1={66 + dip * 0.3} x2="128" y2="91" stroke={skinBase} strokeWidth="7.5" strokeLinecap="round" />
            <line x1="98" y1={58 + dip * 0.5} x2="72" y2={76 + dip * 0.5} stroke={secondary} strokeWidth="8.2" strokeLinecap="round" />
            <line x1="72" y1={76 + dip * 0.5} x2="50" y2="90" stroke={skinBase} strokeWidth="6.5" strokeLinecap="round" />
            <Joint cx={98} cy={58 + dip * 0.5} col={secondary} />
            <path d="M156 32 V64 M151 58 L156 65 L161 58" stroke={primary} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        );
      }
      case 'dead_bug':
      case 'crunch':
      case 'leg_raise':
      case 'twist':
      case 'pallof': {
        const lift = p * 18;
        return (
          <g>
            <rect x="24" y="86" width="152" height="4" rx="2" fill={primary} fillOpacity="0.22" />
            <circle cx={58 + lift * 0.4} cy={71 - lift * 0.5} r="8" fill={`url(#man-${uid})`} />
            <line x1={66 + lift * 0.3} y1={74 - lift * 0.4} x2="108" y2="79" stroke={`url(#man-${uid})`} strokeWidth="11.5" strokeLinecap="round" />
            <ellipse cx="90" cy="74" rx="15" ry="7.4" fill={`url(#mus-${uid})`} />
            <path d={`M108 79 L128 ${56 - lift * 0.3} L148 ${56 - lift * 0.3}`} stroke={`url(#man-${uid})`} strokeWidth="7.5" fill="none" strokeLinecap="round" />
            <line x1="72" y1={72 - lift * 0.3} x2="86" y2={42 - lift * 0.3} stroke={secondary} strokeWidth="5.6" strokeLinecap="round" />
          </g>
        );
      }
      case 'jump_jack':
      case 'jump_rope': {
        const lift = p * 8;
        const spread = 14 + p * 18;
        return (
          <g>
            <circle cx="100" cy={22 - lift} r="8.4" fill={`url(#man-${uid})`} />
            <path d={`M88 ${34 - lift} L112 ${34 - lift} L109 ${64 - lift} L91 ${64 - lift} Z`} fill={`url(#man-${uid})`} />
            <ellipse cx="100" cy={50 - lift} rx="10" ry="11" fill={`url(#mus-${uid})`} opacity="0.6" />
            {/* Arms */}
            <line x1="88" y1={38 - lift} x2={illusType === 'jump_rope' ? 68 : 66 - p * 8} y2={illusType === 'jump_rope' ? 56 - lift : 44 - p * 26} stroke={primary} strokeWidth="6" strokeLinecap="round" />
            <line x1="112" y1={38 - lift} x2={illusType === 'jump_rope' ? 132 : 134 + p * 8} y2={illusType === 'jump_rope' ? 56 - lift : 44 - p * 26} stroke={primary} strokeWidth="6" strokeLinecap="round" />
            {/* Legs */}
            <line x1="94" y1={64 - lift} x2={100 - (illusType === 'jump_rope' ? 7 : spread)} y2={90 - lift} stroke={secondary} strokeWidth="7" strokeLinecap="round" />
            <line x1="106" y1={64 - lift} x2={100 + (illusType === 'jump_rope' ? 7 : spread)} y2={90 - lift} stroke={secondary} strokeWidth="7" strokeLinecap="round" />
            {illusType === 'jump_rope' && (
              <path d={`M68 ${56 - lift} Q100 ${112 - p * 108} 132 ${56 - lift}`} stroke={primary} strokeWidth="1.8" fill="none" strokeDasharray="4 2" />
            )}
          </g>
        );
      }
      case 'walk_jog':
      case 'cycling':
      case 'swim':
      case 'step':
      case 'boxing': {
        const stride = p * 16 - 8;
        return (
          <g>
            <circle cx="104" cy="23" r="8.5" fill={`url(#man-${uid})`} />
            <line x1="102" y1="33" x2="94" y2="59" stroke={`url(#man-${uid})`} strokeWidth="11.5" strokeLinecap="round" />
            <line x1="94" y1="59" x2={116 + stride} y2="73" stroke={primary} strokeWidth="7.8" strokeLinecap="round" />
            <line x1={116 + stride} y1="73" x2={118 + stride} y2="91" stroke={skinBase} strokeWidth="6.5" strokeLinecap="round" />
            <line x1="94" y1="59" x2={74 - stride} y2="87" stroke={skinShade} strokeWidth="7" strokeLinecap="round" />
            <path d={`M102 38 L${120 - stride * 0.4} 45 L${134 + (illusType === 'boxing' ? p * 22 : -stride * 0.4)} 35`} stroke={secondary} strokeWidth="5.6" fill="none" strokeLinecap="round" />
            <path d="M144 54 H174 M168 49 L175 54 L168 59" stroke={primary} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M32 39 H56 M42 49 H58" stroke={primary} strokeOpacity="0.6" strokeWidth="2" strokeLinecap="round" />
          </g>
        );
      }
      default: {
        const arch = p * 22;
        return (
          <g>
            <rect x="26" y="88" width="148" height="4" rx="2" fill={primary} fillOpacity="0.22" />
            <circle cx="68" cy={52 - arch * 0.2} r="8" fill={`url(#man-${uid})`} />
            <path d={`M76 56 Q104 ${56 - arch} 132 58`} stroke={`url(#mus-${uid})`} strokeWidth="11.5" fill="none" strokeLinecap="round" />
            <line x1="76" y1="58" x2="70" y2="88" stroke={skinBase} strokeWidth="6.5" strokeLinecap="round" />
            <line x1="130" y1="60" x2="136" y2="88" stroke={skinBase} strokeWidth="7" strokeLinecap="round" />
            <path d="M98 28 Q108 16 118 26 M113 26 L119 27 L118 21" stroke={secondary} strokeWidth="2.2" fill="none" strokeLinecap="round" />
          </g>
        );
      }
    }
  };

  return (
    <div className={`relative w-full ${compact ? 'h-[104px]' : 'h-52 sm:h-56'} rounded-2xl overflow-hidden mra-border group`}>
      <svg viewBox="0 0 200 104" className="w-full h-full" preserveAspectRatio="xMidYMid meet" aria-label={`Ilustrasi ${category} ${illusType}`}>
        <defs>
          <linearGradient id={`bg-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={bgTop} />
            <stop offset="56%" stopColor={bgMid} />
            <stop offset="100%" stopColor={bgBot} />
          </linearGradient>
          <linearGradient id={`man-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={metalCol} />
            <stop offset="52%" stopColor={skinBase} />
            <stop offset="100%" stopColor={skinShade} />
          </linearGradient>
          <linearGradient id={`mus-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={primary} />
            <stop offset="100%" stopColor={secondary} />
          </linearGradient>
          <radialGradient id={`spot-${uid}`} cx="52%" cy="38%" r="58%">
            <stop offset="0%" stopColor={primary} stopOpacity={isLight ? 0.16 : 0.25} />
            <stop offset="55%" stopColor={secondary} stopOpacity={isLight ? 0.04 : 0.08} />
            <stop offset="100%" stopColor={bgBot} stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="200" height="104" fill={`url(#bg-${uid})`} />
        <rect width="200" height="104" fill={`url(#spot-${uid})`} />
        {/* Studio Perspective Floor Grid */}
        <g stroke={gridCol} strokeWidth="0.9">
          <line x1="8" y1="91" x2="192" y2="91" strokeWidth="1.4" />
          <line x1="26" y1="96" x2="174" y2="96" />
          <line x1="50" y1="91" x2="30" y2="103" />
          <line x1="100" y1="91" x2="100" y2="103" />
          <line x1="150" y1="91" x2="170" y2="103" />
        </g>
        <g className={animated ? 'transition-transform duration-300' : ''}>
          {renderMannequinPose()}
        </g>
      </svg>
      <div
        className="absolute top-2 left-2 px-2 py-0.5 rounded-lg text-[8px] font-display font-bold uppercase tracking-wider backdrop-blur-sm"
        style={{ background: isLight ? 'rgba(255,255,255,0.92)' : 'rgba(4,9,20,0.8)', color: primary, border: `1px solid ${theme?.tokens?.['--border-color'] || 'rgba(148,163,184,0.22)'}` }}
      >
        {category}
      </div>
      {compact ? (
        <div
          className="absolute bottom-1.5 right-2 text-[8px] font-semibold px-1.5 py-0.5 rounded-md backdrop-blur-sm"
          style={{ background: isLight ? 'rgba(255,255,255,0.9)' : 'rgba(4,9,20,0.8)', color: isLight ? '#334155' : '#E2E8F0', border: `1px solid ${theme?.tokens?.['--border-color'] || 'rgba(148,163,184,0.16)'}` }}
        >
          {equipment}
        </div>
      ) : (
        <div
          className="absolute top-2 right-2 text-[9px] font-display font-semibold px-2 py-0.5 rounded-lg backdrop-blur-sm"
          style={{ background: isLight ? 'rgba(255,255,255,0.92)' : 'rgba(4,9,20,0.8)', color: isLight ? '#0F172A' : '#F8FAFC', border: `1px solid ${theme?.tokens?.['--accent-border'] || 'rgba(0,212,255,0.3)'}` }}
        >
          {phase === 0 ? '01 • AWAL' : phase === 1 ? '02 • AKTIF' : '03 • PUNCAK'}
        </div>
      )}
    </div>
  );
}

// Upgraded Anatomical Muscle Map v6.8
function HumanMuscleMap({ view = 'front', primaryIds = [], secondaryIds = [], selectedId = '', onSelectMuscle, compact = false, theme }) {
  const uid = useId().replace(/:/g, '');
  const isLight = Boolean(theme?.isLight);
  const bodyBase = isLight ? '#CBD5E1' : '#1E293B';
  const bodyStroke = isLight ? '#64748B' : '#475569';
  const primary = theme?.tokens?.['--accent-primary'] || '#00D4FF';
  const secondary = theme?.tokens?.['--accent-secondary'] || '#A855F7';

  const getFill = (id) => {
    if (selectedId === id || primaryIds.includes(id)) return `url(#mm-p-${uid})`;
    if (secondaryIds.includes(id)) return `url(#mm-s-${uid})`;
    return bodyBase;
  };
  const getOpacity = (id) => {
    if (selectedId === id || primaryIds.includes(id)) return 0.96;
    if (secondaryIds.includes(id)) return 0.72;
    return 0.74;
  };
  const clickable = typeof onSelectMuscle === 'function';
  const cls = clickable ? 'cursor-pointer transition-all duration-200 hover:opacity-100' : '';

  return (
    <svg viewBox="0 0 120 220" className={compact ? 'h-44 w-auto mx-auto' : 'h-72 sm:h-80 w-auto mx-auto'} aria-label={`Peta otot tampak ${view === 'front' ? 'depan' : 'belakang'}`}>
      <defs>
        <linearGradient id={`mm-p-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={primary} />
          <stop offset="100%" stopColor={isLight ? '#0369A1' : '#38BDF8'} />
        </linearGradient>
        <linearGradient id={`mm-s-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={secondary} />
          <stop offset="100%" stopColor={isLight ? '#4338CA' : '#C084FC'} />
        </linearGradient>
      </defs>
      {/* Head & Neck */}
      <circle cx="60" cy="22" r="13" fill={bodyBase} stroke={bodyStroke} strokeWidth="1.2" />
      <rect x="54" y="34" width="12" height="10" rx="3" fill={bodyBase} />
      {/* Base Limbs Silhouette */}
      <path d="M36 46 L20 96 L15 126" stroke={bodyBase} strokeWidth="12" strokeLinecap="round" fill="none" />
      <path d="M84 46 L100 96 L105 126" stroke={bodyBase} strokeWidth="12" strokeLinecap="round" fill="none" />
      <path d="M47 112 L42 162 L40 206" stroke={bodyBase} strokeWidth="16" strokeLinecap="round" fill="none" />
      <path d="M73 112 L78 162 L80 206" stroke={bodyBase} strokeWidth="16" strokeLinecap="round" fill="none" />

      {view === 'front' ? (
        <>
          <ellipse cx="34" cy="52" rx="10" ry="8" fill={getFill('front_shoulder')} opacity={getOpacity('front_shoulder')} className={cls} onClick={() => onSelectMuscle?.('front_shoulder')} />
          <ellipse cx="86" cy="52" rx="10" ry="8" fill={getFill('front_shoulder')} opacity={getOpacity('front_shoulder')} className={cls} onClick={() => onSelectMuscle?.('front_shoulder')} />
          <path d="M41 46 Q60 43 79 46 L77 68 Q60 72 43 68 Z" fill={getFill('chest')} opacity={getOpacity('chest')} className={cls} onClick={() => onSelectMuscle?.('chest')} stroke={bodyStroke} strokeWidth="0.6" />
          <rect x="20" y="61" width="11" height="27" rx="5" transform="rotate(14 25 74)" fill={getFill('biceps')} opacity={getOpacity('biceps')} className={cls} onClick={() => onSelectMuscle?.('biceps')} />
          <rect x="89" y="61" width="11" height="27" rx="5" transform="rotate(-14 95 74)" fill={getFill('biceps')} opacity={getOpacity('biceps')} className={cls} onClick={() => onSelectMuscle?.('biceps')} />
          <rect x="45" y="70" width="30" height="40" rx="8" fill={getFill('abs')} opacity={getOpacity('abs')} className={cls} onClick={() => onSelectMuscle?.('abs')} stroke={bodyStroke} strokeWidth="0.6" />
          <line x1="60" y1="72" x2="60" y2="108" stroke={isLight ? '#FFFFFF' : '#0F172A'} strokeWidth="1" strokeOpacity="0.45" />
          <line x1="47" y1="84" x2="73" y2="84" stroke={isLight ? '#FFFFFF' : '#0F172A'} strokeWidth="1" strokeOpacity="0.45" />
          <line x1="47" y1="96" x2="73" y2="96" stroke={isLight ? '#FFFFFF' : '#0F172A'} strokeWidth="1" strokeOpacity="0.45" />
          <rect x="38" y="114" width="17" height="46" rx="8" fill={getFill('quads')} opacity={getOpacity('quads')} className={cls} onClick={() => onSelectMuscle?.('quads')} />
          <rect x="65" y="114" width="17" height="46" rx="8" fill={getFill('quads')} opacity={getOpacity('quads')} className={cls} onClick={() => onSelectMuscle?.('quads')} />
          <ellipse cx="42" cy="182" rx="7.5" ry="18" fill={getFill('calves')} opacity={getOpacity('calves')} className={cls} onClick={() => onSelectMuscle?.('calves')} />
          <ellipse cx="78" cy="182" rx="7.5" ry="18" fill={getFill('calves')} opacity={getOpacity('calves')} className={cls} onClick={() => onSelectMuscle?.('calves')} />
        </>
      ) : (
        <>
          <path d="M44 42 Q60 36 76 42 L74 62 Q60 66 46 62 Z" fill={getFill('traps')} opacity={getOpacity('traps')} className={cls} onClick={() => onSelectMuscle?.('traps')} />
          <ellipse cx="34" cy="52" rx="9" ry="7.5" fill={getFill('rear_shoulder')} opacity={getOpacity('rear_shoulder')} className={cls} onClick={() => onSelectMuscle?.('rear_shoulder')} />
          <ellipse cx="86" cy="52" rx="9" ry="7.5" fill={getFill('rear_shoulder')} opacity={getOpacity('rear_shoulder')} className={cls} onClick={() => onSelectMuscle?.('rear_shoulder')} />
          <rect x="20" y="61" width="11" height="27" rx="5" transform="rotate(14 25 74)" fill={getFill('triceps')} opacity={getOpacity('triceps')} className={cls} onClick={() => onSelectMuscle?.('triceps')} />
          <rect x="89" y="61" width="11" height="27" rx="5" transform="rotate(-14 95 74)" fill={getFill('triceps')} opacity={getOpacity('triceps')} className={cls} onClick={() => onSelectMuscle?.('triceps')} />
          <path d="M41 58 L56 64 L54 90 L43 84 Z" fill={getFill('lats')} opacity={getOpacity('lats')} className={cls} onClick={() => onSelectMuscle?.('lats')} />
          <path d="M79 58 L64 64 L66 90 L77 84 Z" fill={getFill('lats')} opacity={getOpacity('lats')} className={cls} onClick={() => onSelectMuscle?.('lats')} />
          <rect x="52" y="72" width="16" height="30" rx="5" fill={getFill('lower_back')} opacity={getOpacity('lower_back')} className={cls} onClick={() => onSelectMuscle?.('lower_back')} />
          <ellipse cx="50" cy="112" rx="11" ry="11" fill={getFill('glutes')} opacity={getOpacity('glutes')} className={cls} onClick={() => onSelectMuscle?.('glutes')} />
          <ellipse cx="70" cy="112" rx="11" ry="11" fill={getFill('glutes')} opacity={getOpacity('glutes')} className={cls} onClick={() => onSelectMuscle?.('glutes')} />
          <rect x="38" y="124" width="17" height="38" rx="8" fill={getFill('hamstrings')} opacity={getOpacity('hamstrings')} className={cls} onClick={() => onSelectMuscle?.('hamstrings')} />
          <rect x="65" y="124" width="17" height="38" rx="8" fill={getFill('hamstrings')} opacity={getOpacity('hamstrings')} className={cls} onClick={() => onSelectMuscle?.('hamstrings')} />
          <ellipse cx="42" cy="182" rx="7.5" ry="18" fill={getFill('calves')} opacity={getOpacity('calves')} className={cls} onClick={() => onSelectMuscle?.('calves')} />
          <ellipse cx="78" cy="182" rx="7.5" ry="18" fill={getFill('calves')} opacity={getOpacity('calves')} className={cls} onClick={() => onSelectMuscle?.('calves')} />
        </>
      )}
    </svg>
  );
}

function SceneArtwork({ variant = 'dashboard', className = 'w-full h-36', theme }) {
  const uid = useId().replace(/:/g, '');
  const t = theme?.tokens || THEME_PRESETS.dark_blue.tokens;
  return (
    <svg viewBox="0 0 480 170" className={className} preserveAspectRatio="xMidYMid slice" fill="none" aria-hidden="true">
      <defs>
        <radialGradient id={`sc-g-${uid}`} cx="80%" cy="46%" r="54%">
          <stop offset="0%" stopColor={t['--accent-primary']} stopOpacity="0.38" />
          <stop offset="48%" stopColor={t['--accent-secondary']} stopOpacity="0.16" />
          <stop offset="100%" stopColor={t['--background']} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`sc-l-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={t['--accent-primary']} />
          <stop offset="100%" stopColor={t['--accent-secondary']} />
        </linearGradient>
      </defs>
      <rect width="480" height="170" fill={`url(#sc-g-${uid})`} />
      {variant === 'dashboard' && (
        <>
          <circle cx="388" cy="84" r="62" stroke={`url(#sc-l-${uid})`} strokeOpacity="0.28" strokeWidth="1.4" strokeDasharray="8 5" />
          <circle cx="388" cy="84" r="42" stroke={`url(#sc-l-${uid})`} strokeOpacity="0.25" strokeWidth="1" />
          <path d="M352 92 H424 M344 70 V114 M432 70 V114 M350 76 V108 M426 76 V108" stroke={`url(#sc-l-${uid})`} strokeOpacity="0.56" strokeWidth="3.6" strokeLinecap="round" />
          <line x1="0" y1="158" x2="480" y2="158" stroke={`url(#sc-l-${uid})`} strokeOpacity="0.26" strokeWidth="1" />
        </>
      )}
      {variant === 'status' && (
        <>
          <circle cx="380" cy="85" r="58" stroke={`url(#sc-l-${uid})`} strokeOpacity="0.38" strokeWidth="1.5" strokeDasharray="6 4" />
          <polygon points="380,24 434,55 434,115 380,146 326,115 326,55" stroke={`url(#sc-l-${uid})`} strokeWidth="2.2" fill={t['--accent-primary']} fillOpacity="0.1" />
        </>
      )}
      {variant === 'workout' && (
        <>
          <rect x="210" y="76" width="230" height="14" rx="7" fill={`url(#sc-l-${uid})`} fillOpacity="0.2" stroke={`url(#sc-l-${uid})`} strokeWidth="1.4" />
          <rect x="232" y="42" width="24" height="82" rx="6" fill={t['--card-background-alt']} stroke={`url(#sc-l-${uid})`} strokeWidth="2" />
          <rect x="394" y="42" width="24" height="82" rx="6" fill={t['--card-background-alt']} stroke={`url(#sc-l-${uid})`} strokeWidth="2" />
        </>
      )}
      {variant === 'empty_stats' && (
        <>
          <circle cx="240" cy="85" r="50" stroke={`url(#sc-l-${uid})`} strokeWidth="1.8" strokeDasharray="7 5" fill={t['--accent-primary']} fillOpacity="0.08" />
          <path d="M205 110 L226 84 L244 96 L275 62" stroke={`url(#sc-l-${uid})`} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
      {variant === 'empty_workouts' && (
        <>
          <circle cx="240" cy="85" r="46" fill={t['--accent-primary']} fillOpacity="0.12" />
          <path d="M210 85 H270 M205 70 V100 M275 70 V100" stroke={`url(#sc-l-${uid})`} strokeWidth="4" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}

function DungeonGateArtwork({ type = 'stone', theme }) {
  const uid = useId().replace(/:/g, '');
  const accent = theme?.tokens?.['--accent-primary'] || '#00D4FF';
  const secondary = theme?.tokens?.['--accent-secondary'] || '#7C3AED';
  const palettes = {
    stone: { c1: '#38BDF8', c2: '#0B1325', c3: '#64748B', label: 'STRENGTH GATE' },
    rift: { c1: accent, c2: '#0C2340', c3: secondary, label: 'ENDURANCE RIFT' },
    shadow: { c1: '#A855F7', c2: '#1C0D38', c3: '#00D4FF', label: 'AGILITY PORTAL' },
    sanctuary: { c1: '#10B981', c2: '#082620', c3: '#34D399', label: 'RECOVERY SANCTUM' },
  };
  const p = palettes[type] || palettes.stone;
  return (
    <div className="relative w-full h-36 rounded-2xl overflow-hidden mra-border" style={{ background: '#050811' }}>
      <svg viewBox="0 0 360 150" className="w-full h-full object-cover" preserveAspectRatio="xMidYMid slice">
        <defs>
          <radialGradient id={`dg-c-${uid}`} cx="50%" cy="62%" r="50%">
            <stop offset="0%" stopColor={p.c1} stopOpacity="0.88" />
            <stop offset="48%" stopColor={p.c3} stopOpacity="0.32" />
            <stop offset="100%" stopColor="#050811" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="360" height="150" fill={p.c2} />
        <ellipse cx="180" cy="96" rx="142" ry="74" fill={`url(#dg-c-${uid})`} />
        <rect x="92" y="54" width="12" height="96" rx="3" fill={p.c1} fillOpacity="0.18" />
        <rect x="256" y="54" width="12" height="96" rx="3" fill={p.c1} fillOpacity="0.18" />
        <path d="M120 148 L120 72 Q180 12 240 72 L240 148" stroke={p.c1} strokeWidth="6" fill="none" strokeOpacity="0.82" />
        <path d="M134 148 L134 78 Q180 28 226 78 L226 148" fill={p.c1} fillOpacity="0.24" stroke="#F8FAFC" strokeWidth="1.2" strokeOpacity="0.54" />
        <ellipse cx="180" cy="96" rx="28" ry="42" stroke={p.c1} fill={p.c3} strokeWidth="1.8" strokeDasharray="6 4" fillOpacity="0.28" />
        <ellipse cx="180" cy="96" rx="14" ry="24" fill="#F8FAFC" fillOpacity="0.62" />
        <circle cx="80" cy="34" r="2" fill={p.c1} opacity="0.7" />
        <circle cx="282" cy="40" r="2.2" fill={p.c3} opacity="0.8" />
        <circle cx="152" cy="24" r="1.5" fill="#F8FAFC" opacity="0.65" />
      </svg>
      <div className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-lg bg-black/65 backdrop-blur-sm border border-white/15 text-[9px] font-display tracking-[0.18em] text-slate-100">
        {p.label}
      </div>
    </div>
  );
}

function AchievementArtwork({ motif, tier, unlocked = false, size = 76, theme }) {
  const uid = useId().replace(/:/g, '');
  const st = getRarityStyle(tier, theme.isLight, theme);
  const stroke = unlocked ? st.color : (theme.isLight ? '#94A3B8' : '#475569');
  const accent = unlocked ? theme.tokens['--text-primary'] : (theme.isLight ? '#CBD5E1' : '#334155');
  const bgInner = theme.isLight ? '#F8FAFC' : '#0B1220';

  return (
    <svg width={size} height={size} viewBox="0 0 80 80" fill="none" aria-hidden="true">
      <defs>
        <radialGradient id={`ach-${uid}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={unlocked ? st.color : '#64748B'} stopOpacity={unlocked ? 0.36 : 0.1} />
          <stop offset="100%" stopColor={bgInner} stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="40" cy="40" r="37" fill={`url(#ach-${uid})`} />
      <polygon points="40,5 70,22 70,58 40,75 10,58 10,22" fill={bgInner} stroke={stroke} strokeWidth={tier === 'Mythic' ? '2.8' : '2.2'} />
      <polygon points="40,12 63,25 63,55 40,68 17,55 17,25" fill="none" stroke={stroke} strokeOpacity="0.34" strokeWidth="1" />
      {motif === 'eye' && (<><path d="M18 40 C26 26 54 26 62 40 C54 54 26 54 18 40 Z" stroke={stroke} strokeWidth="2.4" fill={stroke} fillOpacity="0.14" /><circle cx="40" cy="40" r="8" fill={stroke} /><circle cx="40" cy="40" r="3" fill={accent} /></>)}
      {motif === 'steps' && (<><ellipse cx="31" cy="46" rx="6" ry="10" transform="rotate(-15 31 46)" fill={stroke} fillOpacity="0.7" /><ellipse cx="49" cy="34" rx="6" ry="10" transform="rotate(15 49 34)" fill={stroke} /></>)}
      {motif === 'calendar' && (<><rect x="23" y="25" width="34" height="32" rx="4" stroke={stroke} strokeWidth="2.2" fill={stroke} fillOpacity="0.1" /><path d="M33 46 L38 51 L48 41" stroke={accent} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></>)}
      {motif === 'crown' && (<path d="M22 50 L25 27 L34 38 L40 22 L46 38 L55 27 L58 50 Z" stroke={stroke} fill={stroke} fillOpacity="0.28" strokeWidth="2.2" strokeLinejoin="round" />)}
      {motif === 'sword' && (<><path d="M40 16 L46 46 L40 53 L34 46 Z" fill={stroke} fillOpacity="0.38" stroke={stroke} strokeWidth="2" /><line x1="28" y1="48" x2="52" y2="48" stroke={accent} strokeWidth="2.4" strokeLinecap="round" /></>)}
      {motif === 'shield' && (<path d="M40 17 L59 24 V42 C59 54 49 61 40 65 C31 61 21 54 21 42 V24 Z" stroke={stroke} fill={stroke} fillOpacity="0.2" strokeWidth="2.2" />)}
      {motif === 'wings' && (<path d="M40 43 C27 22 17 28 18 42 C26 42 32 49 40 57 C48 49 54 42 62 42 C63 28 53 22 40 43 Z" stroke={stroke} fill={stroke} fillOpacity="0.25" strokeWidth="2" />)}
      {motif === 'armor' && (<path d="M20 48 Q40 20 60 48 L52 56 Q40 39 28 56 Z" stroke={stroke} fill={stroke} fillOpacity="0.25" strokeWidth="2.2" />)}
      {motif === 'bicep' && (<path d="M23 51 C23 33 37 22 46 31 C50 35 45 41 41 41 L55 41 C57 48 48 55 36 55 Z" stroke={stroke} fill={stroke} fillOpacity="0.25" strokeWidth="2.2" />)}
      {motif === 'stride' && (<><path d="M22 54 L36 39 L47 46 L59 26" stroke={stroke} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" /><circle cx="59" cy="26" r="3.2" fill={accent} /></>)}
      {motif === 'core' && (<><circle cx="40" cy="40" r="15" stroke={stroke} strokeWidth="2" strokeDasharray="5 3" /><circle cx="40" cy="40" r="8" fill={stroke} fillOpacity="0.4" /></>)}
      {motif === 'bolt' && (<path d="M44 15 L25 42 H39 L35 65 L55 38 H41 Z" fill={stroke} fillOpacity="0.38" stroke={stroke} strokeWidth="2" strokeLinejoin="round" />)}
      {motif === 'flex' && (<path d="M19 48 Q40 16 61 48" stroke={stroke} strokeWidth="2.6" fill="none" strokeLinecap="round" />)}
      {motif === 'book' && (<path d="M21 25 H39 V56 H21 Z M41 25 H59 V56 H41 Z" stroke={stroke} strokeWidth="2" fill={stroke} fillOpacity="0.16" />)}
      {motif === 'portal' && (<><ellipse cx="40" cy="40" rx="15" ry="21" stroke={stroke} strokeWidth="2.2" /><ellipse cx="40" cy="40" rx="8" ry="13" fill={stroke} fillOpacity="0.38" /></>)}
      {motif === 'crystal' && (<polygon points="40,15 55,39 40,65 25,39" stroke={stroke} fill={stroke} fillOpacity="0.28" strokeWidth="2.2" />)}
      {motif === 'lv10' && (<text x="40" y="48" textAnchor="middle" fill={stroke} fontSize="22" fontWeight="900" fontFamily="Orbitron, sans-serif">10</text>)}
      {motif === 'lv25' && (<text x="40" y="48" textAnchor="middle" fill={stroke} fontSize="22" fontWeight="900" fontFamily="Orbitron, sans-serif">25</text>)}
      {motif === 'elite' && (<path d="M40 17 L46 33 H62 L49 43 L54 59 L40 49 L26 59 L31 43 L18 33 H34 Z" fill={stroke} fillOpacity="0.38" stroke={stroke} strokeWidth="2" />)}
      {motif === 'monarch' && (<><path d="M22 50 L25 27 L34 38 L40 20 L46 38 L55 27 L58 50 Z" fill={stroke} fillOpacity="0.4" stroke={stroke} strokeWidth="2.2" /><circle cx="40" cy="56" r="4.5" fill={accent} /></>)}
    </svg>
  );
}

// Upgraded Premium Icon Badge Container (Uniform sizing & specular rim!)
function FeatureIconBadge({ icon: Icon, color = 'var(--accent-primary)', size = 'md' }) {
  const dim = size === 'sm' ? 'w-8 h-8 rounded-lg' : size === 'lg' ? 'w-12 h-12 rounded-2xl' : 'w-10 h-10 rounded-xl';
  const ic = size === 'sm' ? 'w-4 h-4' : size === 'lg' ? 'w-6 h-6' : 'w-5 h-5';
  return (
    <div
      className={`${dim} flex items-center justify-center shrink-0 mra-icon-badge`}
      style={{
        background: `linear-gradient(145deg, color-mix(in srgb, ${color} 18%, transparent), color-mix(in srgb, ${color} 6%, transparent))`,
        border: `1px solid color-mix(in srgb, ${color} 32%, transparent)`,
        color,
      }}
    >
      <Icon className={ic} />
    </div>
  );
}

function EmptyStateCard({ variant = 'empty_stats', title, description, ctaLabel, onAction, theme }) {
  return (
    <div className="mra-card rounded-2xl p-6 text-center space-y-3">
      <div className="max-w-xs mx-auto rounded-2xl overflow-hidden mra-border">
        <SceneArtwork variant={variant} className="w-full h-32" theme={theme} />
      </div>
      <h3 className="text-sm font-display font-bold mra-text">{title}</h3>
      <p className="text-xs mra-text-muted max-w-md mx-auto leading-relaxed">{description}</p>
      {ctaLabel && onAction && (
        <button onClick={onAction} className="mra-btn-primary inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-bold">
          {ctaLabel} <ArrowRight className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}

function ConfirmModal({ open, title, message, confirmLabel = 'Ya, Lanjutkan', onConfirm, onCancel, danger = false }) {
  return (
    <AnimatedModal open={open} onClose={onCancel} zIndexClass="z-[90]" borderColor={danger ? 'var(--danger)' : 'var(--accent-border)'}>
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <FeatureIconBadge icon={danger ? AlertTriangle : Info} color={danger ? 'var(--danger)' : 'var(--accent-primary)'} size="sm" />
            <h3 className="text-base font-display font-bold mra-text">{title}</h3>
          </div>
          <button onClick={onCancel} className="p-1.5 rounded-lg mra-surface-sub mra-text-muted hover:mra-text"><X className="w-4 h-4" /></button>
        </div>
        <p className="text-xs mra-text-secondary leading-relaxed">{message}</p>
        <div className="flex justify-end gap-2 pt-2">
          <button onClick={onCancel} className="mra-btn-ghost px-4 py-2 rounded-xl text-xs font-medium">Batal</button>
          <button
            onClick={onConfirm}
            className="px-4 py-2 rounded-xl text-xs font-bold"
            style={{ background: danger ? 'var(--danger)' : 'var(--button-background)', color: danger ? '#FFFFFF' : 'var(--button-text)' }}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </AnimatedModal>
  );
}

// ============================================================================
// 11. IMAGE-READY OPENING ANIMATION & AUTH SCREEN v7.0
// ============================================================================
function CinematicOpening({ onComplete, reducedMotion, customLogoUrl, theme }) {
  const [phase, setPhase] = useState(0);
  const [imageAvailable, setImageAvailable] = useState(true);
  const completeRef = useRef(onComplete);
  completeRef.current = onComplete;

  useEffect(() => {
    if (reducedMotion) { completeRef.current?.(); return undefined; }
    const t1 = setTimeout(() => setPhase(1), 700);
    const t2 = setTimeout(() => setPhase(2), 1850);
    const t3 = setTimeout(() => completeRef.current?.(), 2550);
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
  }, [reducedMotion]);

  if (reducedMotion) return null;
  return (
    <div
      className={`mra-opening fixed inset-0 z-[100] flex flex-col items-center justify-center p-6 transition-opacity duration-700 ${phase === 2 ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}
      style={{ background: 'var(--background)' }}
    >
      {imageAvailable && (
        <img
          src={SPLASH_IMAGE_PATH}
          alt="" aria-hidden="true"
          className="mra-opening__image"
          onError={() => setImageAvailable(false)}
          fetchPriority="high" decoding="async"
        />
      )}
      <div className="mra-opening__overlay" />
      <div className={`relative z-10 flex flex-col items-center text-center max-w-sm mra-opening__content ${phase >= 1 ? 'is-revealed' : ''}`}>
        <div className="relative mb-6">
          <div className="absolute -inset-6 rounded-full mra-spin-slow opacity-55" style={{ border: '1px dashed var(--accent-primary)' }} />
          <div className="absolute -inset-11 rounded-full mra-spin-slow opacity-30" style={{ border: '1px solid var(--accent-secondary)', animationDirection: 'reverse' }} />
          <MraGymLogo size={96} customLogoUrl={customLogoUrl} animated theme={theme} />
        </div>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-[0.22em] text-white drop-shadow-lg">{APP_NAME}</h1>
        <p className="font-display text-[11px] tracking-[0.28em] mt-2 font-semibold" style={{ color: 'var(--accent-primary)' }}>{APP_TAGLINE}</p>
        <p className="text-[10px] text-white/75 mt-1">{APP_DEVELOPER} • Version {APP_VERSION}</p>
        {!imageAvailable && <p className="text-[10px] text-white/65 mt-3">Foto splash belum tersedia — tambahkan foto referensi ke <code>public/assets/brand/splash-reference.webp</code>.</p>}
        <div className="w-52 h-1 rounded-full overflow-hidden mt-6 bg-white/20">
          <div className="h-full rounded-full transition-all duration-1000" style={{ width: phase >= 1 ? '100%' : '24%', background: 'var(--button-background)' }} />
        </div>
        <button onClick={() => completeRef.current?.()} className="mt-7 mra-opening__skip px-4 py-2 rounded-full text-[11px] font-semibold">Lewati Intro <span aria-hidden="true">→</span></button>
      </div>
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-10 text-[9px] tracking-[0.2em] uppercase text-white/45">ARISE • TRAIN • EVOLVE</div>
    </div>
  );
}

function AuthScreen({ hasExistingAccount, savedEmail, onLogin, onRegister, theme, onToggleTheme }) {
  const [mode, setMode] = useState(hasExistingAccount ? 'login' : 'register');
  const [name, setName] = useState('');
  const [email, setEmail] = useState(savedEmail || '');
  const [password, setPassword] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [rememberEmail, setRememberEmail] = useState(Boolean(savedEmail));
  const [err, setErr] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [busy, setBusy] = useState(false);


  const handleSubmit = async (e) => {
    e.preventDefault();
    if (busy) return;

    setErr('');
    setInfoMsg('');

    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErr('Masukkan alamat email yang valid.');
      return;
    }

    if (mode === 'register') {
      if (password.length < 6) {
        setErr('Kata sandi minimal 6 karakter.');
        return;
      }

      if (!name.trim()) {
        setErr('Nama tampilan wajib diisi.');
        return;
      }

      if (password !== confirmPw) {
        setErr('Konfirmasi kata sandi tidak cocok.');
        return;
      }

      setBusy(true);
      try {
        const result = await onRegister({
          name: name.trim(),
          email: cleanEmail,
          password,
        });

        if (result?.cancelled) {
          setInfoMsg('Proses registrasi dibatalkan. Silakan coba kembali.');
          return;
        }

        if (rememberEmail) {
          safeStorageSet(REMEMBER_EMAIL_KEY, cleanEmail);
        } else {
          safeStorageRemove(REMEMBER_EMAIL_KEY);
        }

        if (result?.needsEmailConfirmation) {
          setInfoMsg(
            'Akun berhasil dibuat. Silakan periksa email untuk konfirmasi, kemudian masuk kembali.'
          );
        }
      } catch (error) {
        setErr(error?.message || 'Registrasi gagal. Silakan coba lagi.');
      } finally {
        setBusy(false);
      }

      return;
    }

    if (!password) {
      setErr('Masukkan kata sandi.');
      return;
    }

    setBusy(true);
    try {
      const loginResult = await onLogin({
        email: cleanEmail,
        password,
        rememberEmail,
      });

      if (loginResult === false) {
        setInfoMsg('Proses login dibatalkan. Silakan coba masuk kembali.');
        return;
      }

      if (rememberEmail) {
        safeStorageSet(REMEMBER_EMAIL_KEY, cleanEmail);
      } else {
        safeStorageRemove(REMEMBER_EMAIL_KEY);
      }
    } catch (error) {
      setErr(error?.message || 'Login gagal. Periksa email dan kata sandi.');
    } finally {
      setBusy(false);
    }
  };


  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute top-4 right-4 z-20">
        <button onClick={onToggleTheme} className="mra-btn-ghost px-3 py-2 rounded-xl text-xs font-medium inline-flex items-center gap-1.5">
          {theme.isLight ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
          <span>{theme.isLight ? 'Dark Mode' : 'Light Mode'}</span>
        </button>
      </div>
      <div className="w-full max-w-md relative z-10 mra-card rounded-3xl p-6 sm:p-8 space-y-5 mra-hero-shimmer">
        <div className="flex flex-col items-center text-center gap-2">
          <MraGymLogo size={68} animated theme={theme} />
          <h1 className="font-display text-xl sm:text-2xl font-extrabold tracking-[0.16em] mra-text mt-1">{APP_NAME}</h1>
          <p className="font-display text-[10px] tracking-[0.26em] font-semibold" style={{ color: 'var(--accent-primary)' }}>{APP_TAGLINE}</p>
          <p className="text-[11px] mra-text-muted">by {APP_DEVELOPER} • v{APP_VERSION} • Akun cloud & lokal</p>
          <p className="text-[10px] mra-text-muted max-w-xs">Akun terdaftar menggunakan Supabase Auth. Akun tamu tetap menggunakan penyimpanan lokal.</p>
        </div>

        <div className="grid grid-cols-2 gap-1 p-1 rounded-2xl mra-surface-sub">
          <button type="button" onClick={() => { setMode('login'); setErr(''); setInfoMsg(''); }} className={`py-2 rounded-xl text-xs font-semibold transition-all ${mode === 'login' ? 'mra-btn-primary' : 'mra-text-muted'}`}>Masuk</button>
          <button type="button" onClick={() => { setMode('register'); setErr(''); setInfoMsg(''); }} className={`py-2 rounded-xl text-xs font-semibold transition-all ${mode === 'register' ? 'mra-btn-primary' : 'mra-text-muted'}`}>Daftar Baru</button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          {mode === 'register' && (
            <div className="space-y-1">
              <label className="text-[11px] mra-text-secondary font-medium">Nama Panggilan</label>
              <div className="relative">
                <User className="w-4 h-4 absolute left-3 top-2.5 mra-text-muted" />
                <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Contoh: Raka" className="w-full mra-input rounded-xl pl-9 pr-3 py-2.5 text-xs" />
              </div>
            </div>
          )}
          <div className="space-y-1">
            <label className="text-[11px] mra-text-secondary font-medium">Email</label>
            <div className="relative">
              <Mail className="w-4 h-4 absolute left-3 top-2.5 mra-text-muted" />
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="kamu@email.com" className="w-full mra-input rounded-xl pl-9 pr-3 py-2.5 text-xs" />
            </div>
          </div>
          <div className="space-y-1">
            <label className="text-[11px] mra-text-secondary font-medium">Kata Sandi</label>
            <div className="relative">
              <KeyRound className="w-4 h-4 absolute left-3 top-2.5 mra-text-muted" />
              <input type={showPw ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Minimal 6 karakter" className="w-full mra-input rounded-xl pl-9 pr-9 py-2.5 text-xs" />
              <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-2.5 mra-text-muted hover:mra-text">
                {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
          {mode === 'register' && (
            <div className="space-y-1">
              <label className="text-[11px] mra-text-secondary font-medium">Konfirmasi Kata Sandi</label>
              <input type={showPw ? 'text' : 'password'} value={confirmPw} onChange={(e) => setConfirmPw(e.target.value)} placeholder="Ulangi kata sandi" className="w-full mra-input rounded-xl px-3 py-2.5 text-xs" />
            </div>
          )}

          <div className="flex items-center justify-between text-[11px]">
            <label className="inline-flex items-center gap-1.5 mra-text-secondary cursor-pointer">
              <input type="checkbox" checked={rememberEmail} onChange={(e) => setRememberEmail(e.target.checked)} className="accent-sky-500 rounded" />
              <span>Ingat email saja</span>
            </label>
            {mode === 'login' && (
              <button type="button" onClick={() => setInfoMsg('Akun disimpan lokal di browser ini. Anda bisa membuat akun baru jika lupa kata sandi atau memakai tombol mode tamu.')} className="font-medium hover:underline" style={{ color: 'var(--accent-primary)' }}>
                Lupa sandi?
              </button>
            )}
          </div>

          {err && <div className="p-2.5 rounded-xl text-[11px] border" style={{ background: 'var(--danger-soft)', borderColor: 'var(--danger)', color: 'var(--danger)' }}>{err}</div>}
          {infoMsg && <div className="p-2.5 rounded-xl text-[11px] border" style={{ background: 'var(--accent-soft)', borderColor: 'var(--accent-border)', color: 'var(--text-primary)' }}>{infoMsg}</div>}

          <button type="submit" disabled={busy} className="w-full mra-btn-primary py-3 rounded-xl text-xs font-display font-bold tracking-wider">
            {mode === 'login' ? `MASUK KE ${APP_NAME}` : 'MULAI PERJALANAN BARU'}
          </button>
        </form>

        <div className="pt-2 border-t mra-border-top text-center space-y-2">
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                if (busy) return;
                setBusy(true);
                setErr('');
                setInfoMsg('');

                try {
                  const result = await onRegister({
                    name: 'Athlete',
                    email: 'guest@mragym.local',
                    password: '',
                  });

                  if (result?.cancelled) {
                    setInfoMsg('Proses masuk sebagai tamu dibatalkan.');
                  }
                } catch (error) {
                  setErr(error?.message || 'Gagal masuk sebagai tamu.');
                } finally {
                  setBusy(false);
                }
              }}
              className="w-full mra-btn-ghost py-2.5 rounded-xl text-xs font-medium disabled:opacity-50"
            >
              {busy ? 'Memproses...' : 'Lanjutkan sebagai Tamu (Cepat)'}
            </button>
          <p className="text-[10px] mra-text-muted leading-relaxed">
            Data akun cloud disimpan dengan pembatasan akses per pengguna. Akun tamu tersimpan di perangkat ini.
          </p>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 12. MODALS: UNIFIED SEARCH, WHAT'S NEW & UPGRADED EXERCISE DETAIL v6.8
// ============================================================================
function UnifiedSearchModal({ open, onClose, state, onNavigate, onInspectExercise, onSelectQuest, onSelectAchievement }) {
  const [query, setQuery] = useState('');
  const inputRef = useRef(null);
  useEffect(() => {
    if (open) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 80);
    }
  }, [open]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const match = (txt) => !q || String(txt || '').toLowerCase().includes(q);
    return {
      exercises: FULL_EXERCISE_LIBRARY.filter((e) => match(`${e.name} ${e.category} ${e.targetMuscle} ${e.equipment} ${e.difficulty} ${e.whatIsIt}`)).slice(0, q ? 12 : 6),
      quests: [...QUEST_DEFINITIONS, ...(state.customQuests || [])].filter((qt) => match(`${qt.title} ${qt.desc} ${qt.type}`)).slice(0, 4),
      achievements: ACHIEVEMENTS_20.filter((a) => match(`${a.name} ${a.desc} ${a.tier}`)).slice(0, 4),
      dungeons: DUNGEON_DEFINITIONS.filter((d) => match(`${d.title} ${d.subtitle} ${d.desc}`)).slice(0, 3),
      nutrition: NUTRITION_GUIDE_SECTIONS.filter((n) => match(`${n.id} ${n.summary}`)).slice(0, 3),
    };
  }, [query, state.customQuests]);

  return (
    <AnimatedModal open={open} onClose={onClose} maxWidth="max-w-xl" zIndexClass="z-[80]">
      <div className="space-y-4 max-h-[82vh] flex flex-col">
        <div className="flex items-center gap-2 border-b mra-border-bottom pb-3">
          <Search className="w-4 h-4 shrink-0" style={{ color: 'var(--accent-primary)' }} />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari latihan (mis. Push-Up), otot, quest, dungeon, achievement..."
            className="w-full bg-transparent outline-none text-xs sm:text-sm mra-text"
          />
          <button onClick={onClose} className="p-1.5 rounded-lg mra-surface-sub mra-text-muted hover:mra-text"><X className="w-4 h-4" /></button>
        </div>

        <div className="overflow-y-auto space-y-4 pr-1">
          {results.exercises.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-[10px] font-display uppercase tracking-wider mra-text-muted">Latihan ({results.exercises.length})</div>
              {results.exercises.map((ex) => (
                <button
                  key={ex.id}
                  onClick={() => { onClose(); onInspectExercise(ex); }}
                  className="w-full text-left p-2.5 rounded-xl mra-surface-sub hover:border-[var(--accent-primary)] transition-all flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold mra-text truncate">{ex.name}</div>
                    <div className="text-[10px] mra-text-muted truncate">{ex.category} • {ex.targetMuscle} • {ex.equipment}</div>
                  </div>
                  <ChevronRight className="w-4 h-4 mra-text-muted shrink-0" />
                </button>
              ))}
            </div>
          )}

          {results.quests.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-[10px] font-display uppercase tracking-wider mra-text-muted">Quest</div>
              {results.quests.map((qt) => (
                <button key={qt.id} onClick={() => { onClose(); onSelectQuest?.(qt); onNavigate('quests'); }} className="w-full text-left p-2.5 rounded-xl mra-surface-sub hover:border-[var(--accent-primary)] flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold mra-text truncate">{qt.title}</div>
                    <div className="text-[10px] mra-text-muted">{qt.type} • +{qt.exp} XP</div>
                  </div>
                  <ScrollText className="w-4 h-4 shrink-0" style={{ color: 'var(--accent-primary)' }} />
                </button>
              ))}
            </div>
          )}

          {results.dungeons.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-[10px] font-display uppercase tracking-wider mra-text-muted">Dungeon</div>
              {results.dungeons.map((d) => (
                <button key={d.id} onClick={() => { onClose(); onNavigate('dungeons'); }} className="w-full text-left p-2.5 rounded-xl mra-surface-sub hover:border-[var(--accent-primary)] flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold mra-text truncate">{d.title} — {d.subtitle}</div>
                    <div className="text-[10px] mra-text-muted">{d.difficulty} • {d.estMinutes} menit</div>
                  </div>
                  <Swords className="w-4 h-4 shrink-0" style={{ color: 'var(--accent-secondary)' }} />
                </button>
              ))}
            </div>
          )}

          {results.achievements.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-[10px] font-display uppercase tracking-wider mra-text-muted">Achievement</div>
              {results.achievements.map((a) => (
                <button key={a.id} onClick={() => { onClose(); onSelectAchievement?.(a); onNavigate('achievements'); }} className="w-full text-left p-2.5 rounded-xl mra-surface-sub hover:border-[var(--accent-primary)] flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold mra-text truncate">{a.name}</div>
                    <div className="text-[10px] mra-text-muted">{a.tier} • +{a.xp} XP</div>
                  </div>
                  <Trophy className="w-4 h-4 shrink-0" style={{ color: 'var(--warning)' }} />
                </button>
              ))}
            </div>
          )}

          {results.nutrition.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-[10px] font-display uppercase tracking-wider mra-text-muted">Panduan Nutrisi</div>
              {results.nutrition.map((n) => (
                <button key={n.id} onClick={() => { onClose(); onNavigate('nutrition'); }} className="w-full text-left p-2.5 rounded-xl mra-surface-sub hover:border-[var(--accent-primary)] flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold mra-text truncate">{n.id}</div>
                    <div className="text-[10px] mra-text-muted truncate">{n.summary}</div>
                  </div>
                  <Apple className="w-4 h-4 shrink-0" style={{ color: 'var(--success)' }} />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </AnimatedModal>
  );
}

function WhatsNewModal({ open, onClose }) {
  return (
    <AnimatedModal open={open} onClose={onClose} maxWidth="max-w-lg" zIndexClass="z-[85]">
      <div className="space-y-4 max-h-[84vh] flex flex-col">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="mra-pill text-[9px] font-display font-bold uppercase px-2.5 py-0.5 rounded-full">What&apos;s New</span>
            <h2 className="font-display text-lg font-extrabold mra-text mt-1.5">{APP_NAME} v{APP_VERSION}</h2>
            <p className="text-[11px] mra-text-muted">{APP_TAGLINE} • {APP_DEVELOPER}</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg mra-surface-sub mra-text-muted hover:mra-text"><X className="w-4 h-4" /></button>
        </div>

        <div className="overflow-y-auto space-y-2.5 pr-1">
          {RELEASE_NOTES.map((note, idx) => (
            <div key={idx} className="p-3.5 rounded-2xl mra-surface-sub space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[9px] font-display font-bold px-2 py-0.5 rounded-md" style={{ background: 'var(--accent-soft)', color: 'var(--accent-primary)' }}>{note.badge}</span>
                <span className="text-xs font-semibold mra-text">{note.title}</span>
              </div>
              <p className="text-[11px] mra-text-secondary leading-relaxed">{note.desc}</p>
            </div>
          ))}
        </div>

        <button onClick={onClose} className="w-full mra-btn-primary py-2.5 rounded-xl text-xs font-display font-bold tracking-wide">
          Mulai Jelajahi v{APP_VERSION}
        </button>
      </div>
    </AnimatedModal>
  );
}

// Upgraded v6.8 Exercise Detail Modal — Super Clear "Apa Itu?", Benefits, Tempo, Interactive Tabs & Bug-Free Switching!
function ExerciseDetailModal({ exercise, onClose, onStart, isFav, onToggleFav, onSelectExercise, theme, reducedMotion }) {
  const [phase, setPhase] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);
  const [mapView, setMapView] = useState('front');
  const [detailTab, setDetailTab] = useState('overview'); // 'overview' | 'steps' | 'muscles' | 'safety'
  const scrollBodyRef = useRef(null);

  useEffect(() => {
    if (!exercise) return;
    setPhase(0);
    setDetailTab('overview');
    setMapView(exercise.category === 'Back' || exercise.category === 'Legs' ? 'back' : 'front');
    if (scrollBodyRef.current) scrollBodyRef.current.scrollTop = 0;
  }, [exercise?.id]);

  useEffect(() => {
    if (!exercise || !autoPlay || reducedMotion) return undefined;
    const t = setInterval(() => setPhase((p) => (p + 1) % 3), 1900);
    return () => clearInterval(t);
  }, [exercise, autoPlay, reducedMotion]);

  if (!exercise) return null;
  const muscleIds = exercise.muscleIds || { primary: [], secondary: [] };
  const altExercise = findExerciseByName(exercise.alternativeExercise);
  const varExercise = findExerciseByName(exercise.variationExercise);
  const related = FULL_EXERCISE_LIBRARY.filter((e) => e.category === exercise.category && e.id !== exercise.id).slice(0, 4);

  const handleJumpExercise = (targetEx) => {
    if (!targetEx || !onSelectExercise) return;
    onSelectExercise(targetEx);
  };

  const tabs = [
    { id: 'overview', label: 'Apa Itu?' },
    { id: 'steps', label: 'Langkah' },
    { id: 'muscles', label: 'Peta Otot' },
    { id: 'safety', label: 'Aman & Variasi' },
  ];

  return (
    <AnimatedModal open={Boolean(exercise)} onClose={onClose} maxWidth="max-w-2xl" zIndexClass="z-[82]">
      <div className="space-y-4 max-h-[86vh] flex flex-col">
        {/* Sticky Header */}
        <div className="flex items-start justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap mb-1.5">
              <span className="mra-pill text-[9px] font-display font-bold px-2.5 py-0.5 rounded-full">{exercise.categoryLabel}</span>
              <span className="text-[10px] font-medium px-2 py-0.5 rounded-md mra-surface-sub mra-text-secondary">{exercise.difficulty}</span>
              <span className="text-[10px] font-medium px-2 py-0.5 rounded-md mra-surface-sub mra-text-secondary">{exercise.equipment}</span>
              {exercise.environment === 'home' && <span className="text-[10px] font-medium px-2 py-0.5 rounded-md" style={{ background: 'var(--success-soft)', color: 'var(--success)' }}>Rumah</span>}
            </div>
            <h2 className="font-display text-lg sm:text-xl font-extrabold mra-text leading-tight">{exercise.name}</h2>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onToggleFav(exercise.id)}
              className="p-2 rounded-xl mra-surface-sub transition-transform active:scale-90"
              aria-label="Simpan Favorit"
            >
              <Star className="w-4 h-4" fill={isFav ? 'var(--warning)' : 'none'} style={{ color: isFav ? 'var(--warning)' : 'var(--text-muted)' }} />
            </button>
            <button type="button" onClick={onClose} className="p-2 rounded-xl mra-surface-sub mra-text-muted hover:mra-text" aria-label="Tutup Detail"><X className="w-4 h-4" /></button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div ref={scrollBodyRef} className="overflow-y-auto space-y-4 pr-1 flex-1">
          {/* Interactive Multi-Phase Visual Stage */}
          <div className="space-y-2">
            <ExerciseIllustration
              category={exercise.category}
              illusType={exercise.illusType}
              equipment={exercise.equipment}
              theme={theme}
              phase={phase}
              animated={!reducedMotion}
            />
            <div className="rounded-2xl mra-surface-sub p-3 space-y-2">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="text-[10px] font-semibold mra-text-secondary">Visual Coach · Tahap {phase + 1} dari 3</div>
                <div className="flex gap-1.5">
                  <button type="button" onClick={() => { setAutoPlay(false); setPhase((p) => Math.max(0, p - 1)); }} disabled={phase === 0} className="px-2.5 py-1 rounded-lg text-[10px] mra-btn-ghost disabled:opacity-40 inline-flex items-center gap-1"><SkipBack className="w-3 h-3" /> Previous</button>
                  <button type="button" onClick={() => { setAutoPlay(false); setPhase((p) => Math.min(2, p + 1)); }} disabled={phase === 2} className="px-2.5 py-1 rounded-lg text-[10px] mra-btn-ghost disabled:opacity-40 inline-flex items-center gap-1">Next <SkipForward className="w-3 h-3" /></button>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-black/5 dark:bg-white/5">
                {['01 Awal', '02 Aktif', '03 Puncak'].map((lbl, idx) => (
                  <button key={lbl} type="button" onClick={() => { setAutoPlay(false); setPhase(idx); }} aria-pressed={phase === idx} className={`px-2 py-1.5 rounded-lg text-[10px] font-semibold transition-all ${phase === idx ? 'mra-btn-primary' : 'mra-text-muted hover:mra-text'}`}>{lbl}</button>
                ))}
              </div>
              <div className="flex items-center justify-between gap-2">
                <p className="text-[10px] mra-text-secondary leading-relaxed">{phase === 0 ? 'Atur posisi awal dan stabilkan tubuh sebelum mulai.' : phase === 1 ? 'Lakukan fase gerakan secara perlahan dan jaga kontrol postur.' : 'Selesaikan fase gerak tanpa mengunci sendi atau memaksakan rentang gerak.'}</p>
                <button type="button" onClick={() => setAutoPlay((a) => !a)} className="shrink-0 px-2.5 py-1.5 rounded-lg text-[10px] mra-btn-ghost inline-flex items-center gap-1">{autoPlay ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}<span>{autoPlay ? 'Jeda' : 'Putar'}</span></button>
              </div>
            </div>
          </div>

          {/* Key Quick Metrics Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
            <div className="p-2.5 rounded-xl mra-surface-sub">
              <div className="text-[9px] uppercase tracking-wider mra-text-muted">Target Utama</div>
              <div className="font-semibold mra-text mt-0.5 leading-snug">{exercise.targetMuscle}</div>
            </div>
            <div className="p-2.5 rounded-xl mra-surface-sub">
              <div className="text-[9px] uppercase tracking-wider mra-text-muted">Set & Rep</div>
              <div className="font-semibold mra-text mt-0.5">{exercise.prescription}</div>
            </div>
            <div className="p-2.5 rounded-xl mra-surface-sub">
              <div className="text-[9px] uppercase tracking-wider mra-text-muted">Tempo Gerak</div>
              <div className="font-semibold mra-text mt-0.5">{exercise.tempo}</div>
            </div>
            <div className="p-2.5 rounded-xl mra-surface-sub">
              <div className="text-[9px] uppercase tracking-wider mra-text-muted">Istirahat</div>
              <div className="font-semibold mra-text mt-0.5">{exercise.restSec > 0 ? `${exercise.restSec} detik` : 'Fleksibel'}</div>
            </div>
          </div>

          {/* Sub-Tab Selector inside Modal */}
          <div className="grid grid-cols-4 gap-1 p-1 rounded-2xl mra-surface-sub">
            {tabs.map((tb) => (
              <button
                key={tb.id}
                type="button"
                onClick={() => setDetailTab(tb.id)}
                className={`py-2 px-1 rounded-xl text-[10px] sm:text-xs font-semibold transition-all truncate ${detailTab === tb.id ? 'mra-btn-primary' : 'mra-text-muted hover:mra-text'}`}
              >
                {tb.label}
              </button>
            ))}
          </div>

          {/* TAB 1: APA ITU & MANFAAT */}
          {detailTab === 'overview' && (
            <div className="space-y-3">
              <div className="p-4 rounded-2xl mra-surface-sub space-y-1.5" style={{ borderColor: 'var(--accent-border)' }}>
                <div className="flex items-center gap-2 text-xs font-display font-bold" style={{ color: 'var(--accent-primary)' }}>
                  <BookOpen className="w-4 h-4 shrink-0" />
                  <span>Apa itu {exercise.name}?</span>
                </div>
                <p className="text-xs mra-text-secondary leading-relaxed">{exercise.whatIsIt}</p>
              </div>

              <div className="p-3.5 rounded-2xl mra-surface-sub space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold mra-text">
                  <Sparkles className="w-4 h-4 shrink-0" style={{ color: 'var(--accent-secondary)' }} />
                  <span>Manfaat Utama</span>
                </div>
                <ul className="space-y-1.5 text-xs mra-text-secondary">
                  {(exercise.benefits || []).map((b, i) => (
                    <li key={i} className="flex items-start gap-2 leading-relaxed">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" style={{ color: 'var(--success)' }} />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                <div className="p-3 rounded-xl mra-surface-sub">
                  <div className="text-[10px] uppercase tracking-wider mra-text-muted">Cek Postur Kunci</div>
                  <p className="mra-text-secondary mt-1 leading-relaxed">{exercise.formCheck}</p>
                </div>
                <div className="p-3 rounded-xl mra-surface-sub">
                  <div className="text-[10px] uppercase tracking-wider mra-text-muted">Otot Pendukung</div>
                  <p className="mra-text font-medium mt-1">{exercise.secondaryMuscle}</p>
                  <div className="text-[10px] mra-text-muted mt-1">Tipe: {exercise.exerciseType} • Streak: {exercise.streakActivityGroup}</div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: LANGKAH & PERNAPASAN */}
          {detailTab === 'steps' && (
            <div className="space-y-3">
              <div className="p-3.5 rounded-2xl mra-surface-sub space-y-1">
                <div className="text-xs font-semibold mra-text">Posisi Awal</div>
                <p className="text-xs mra-text-secondary leading-relaxed">{exercise.startingPosition}</p>
              </div>
              <div className="p-3.5 rounded-2xl mra-surface-sub space-y-2.5">
                <div className="text-xs font-semibold mra-text">Langkah Pelaksanaan Bertahap</div>
                <ol className="space-y-2">
                  {exercise.instructions.map((s, i) => (
                    <li key={i} className="flex items-start gap-2.5 text-xs mra-text-secondary leading-relaxed">
                      <span className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-display font-bold shrink-0 mt-0.5" style={{ background: 'var(--accent-soft)', color: 'var(--accent-primary)' }}>
                        {i + 1}
                      </span>
                      <span>{s}</span>
                    </li>
                  ))}
                </ol>
              </div>
              <div className="p-3.5 rounded-2xl mra-surface-sub space-y-1" style={{ borderColor: 'var(--accent-border)' }}>
                <div className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--accent-primary)' }}>
                  <Wind className="w-4 h-4 shrink-0" />
                  <span>Pola Pernapasan</span>
                </div>
                <p className="text-xs mra-text-secondary leading-relaxed">{exercise.breathingPattern}</p>
              </div>
            </div>
          )}

          {/* TAB 3: PETA OTOT */}
          {detailTab === 'muscles' && (
            <div className="p-4 rounded-2xl mra-surface-sub space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="text-xs font-semibold mra-text">Peta Otot Terlibat</div>
                <div className="flex gap-1.5">
                  <button type="button" onClick={() => setMapView('front')} className={`px-3 py-1 rounded-lg text-[10px] font-semibold ${mapView === 'front' ? 'mra-btn-primary' : 'mra-btn-ghost'}`}>Depan</button>
                  <button type="button" onClick={() => setMapView('back')} className={`px-3 py-1 rounded-lg text-[10px] font-semibold ${mapView === 'back' ? 'mra-btn-primary' : 'mra-btn-ghost'}`}>Belakang</button>
                </div>
              </div>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-6">
                <HumanMuscleMap view={mapView} primaryIds={muscleIds.primary} secondaryIds={muscleIds.secondary} compact theme={theme} />
                <div className="text-xs space-y-2.5 max-w-xs">
                  <div className="flex items-start gap-2.5">
                    <span className="w-3 h-3 rounded-sm mt-0.5 shrink-0" style={{ background: 'var(--accent-primary)' }} />
                    <div>
                      <div className="text-[10px] mra-text-muted uppercase tracking-wider">Otot Utama</div>
                      <div className="font-semibold mra-text">{exercise.targetMuscle}</div>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <span className="w-3 h-3 rounded-sm mt-0.5 shrink-0" style={{ background: 'var(--accent-secondary)' }} />
                    <div>
                      <div className="text-[10px] mra-text-muted uppercase tracking-wider">Otot Pendukung</div>
                      <div className="font-medium mra-text-secondary">{exercise.secondaryMuscle}</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: AMAN, KESALAHAN & VARIASI KLIKABEL */}
          {detailTab === 'safety' && (
            <div className="space-y-3">
              <div className="p-3.5 rounded-2xl space-y-1.5 border" style={{ background: 'var(--warning-soft)', borderColor: 'var(--warning)' }}>
                <div className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--warning)' }}>
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>Kesalahan Umum yang Perlu Dihindari</span>
                </div>
                <ul className="list-disc pl-5 text-xs mra-text-secondary space-y-1 leading-relaxed">
                  {exercise.commonMistakes.map((m, i) => <li key={i}>{m}</li>)}
                </ul>
              </div>
              <div className="p-3.5 rounded-2xl mra-surface-sub space-y-1">
                <div className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--success)' }}>
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>Tips Keamanan</span>
                </div>
                <p className="text-xs mra-text-secondary leading-relaxed">{exercise.safetyTips}</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => handleJumpExercise(altExercise)}
                  className="p-3 rounded-xl mra-surface-sub text-left hover:border-[var(--accent-primary)] transition-all flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-[9px] uppercase tracking-wider mra-text-muted">Alternatif Lebih Ringan</div>
                    <div className="text-xs font-semibold mra-text mt-0.5 truncate">{exercise.alternativeExercise}</div>
                  </div>
                  <ChevronRight className="w-4 h-4 shrink-0" style={{ color: 'var(--accent-primary)' }} />
                </button>
                <button
                  type="button"
                  onClick={() => handleJumpExercise(varExercise)}
                  className="p-3 rounded-xl mra-surface-sub text-left hover:border-[var(--accent-primary)] transition-all flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-[9px] uppercase tracking-wider mra-text-muted">Variasi Gerakan</div>
                    <div className="text-xs font-semibold mra-text mt-0.5 truncate">{exercise.variationExercise}</div>
                  </div>
                  <ChevronRight className="w-4 h-4 shrink-0" style={{ color: 'var(--accent-secondary)' }} />
                </button>
              </div>
            </div>
          )}

          {/* Related exercises always accessible */}
          {related.length > 0 && (
            <div className="space-y-1.5 pt-1">
              <div className="text-[10px] font-display uppercase tracking-wider mra-text-muted">Latihan Terkait ({exercise.category})</div>
              <div className="flex flex-wrap gap-1.5">
                {related.map((r) => (
                  <button key={r.id} type="button" onClick={() => handleJumpExercise(r)} className="px-2.5 py-1.5 rounded-lg mra-btn-ghost text-[10px] font-medium hover:border-[var(--accent-primary)]">
                    {r.name}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Bottom Action Row */}
        <div className="flex gap-2 pt-2 border-t mra-border-top shrink-0">
          <button
            type="button"
            onClick={() => { onStart([exercise], exercise.name); onClose(); }}
            className="flex-1 mra-btn-primary py-3 rounded-xl text-xs font-display font-bold tracking-wider inline-flex items-center justify-center gap-1.5"
          >
            <Play className="w-4 h-4" /> Mulai Latihan Ini
          </button>
          <button type="button" onClick={onClose} className="mra-btn-ghost px-4 py-3 rounded-xl text-xs font-medium">Tutup</button>
        </div>
      </div>
    </AnimatedModal>
  );
}

// ============================================================================
// 13. VIEWS: DASHBOARD, STREAK, WORKOUT, MUSCLE MAP, PLANNER
// ============================================================================
function DashboardView({ state, progression, rank, streakSnap, onNavigate, onStartQuick, onToggleRestToday, onInspectExercise, theme, reducedMotion }) {
  const [heroImageAvailable, setHeroImageAvailable] = useState(true);
  const dc = state.settings.dashboardCards || {};
  const todayISO = streakSnap.todayISO;
  const workoutsToday = state.workouts.filter((w) => toLocalISOFromStr(w.date, streakSnap.tz) === todayISO).length;
  const weeklyWorkouts = streakSnap.thisWeekActiveDays;
  const weeklyTarget = streakSnap.weeklyGoalDays;
  const weeklyPct = streakSnap.weeklyConsistencyPct;
  const isRestToday = streakSnap.isTodayRest;
  const unlockedCount = Object.keys(state.unlockedAchievements || {}).length;
  const latestMeas = state.measurements[0] || null;
  const latestBmi = latestMeas ? evaluateBMI(latestMeas) : null;
  const latestSleep = state.healthLogs[0]?.sleepHours || 0;
  const waterCount = state.waterToday?.date === todayISO ? state.waterToday.count : 0;
  const waterPct = Math.min(100, Math.round((waterCount / Math.max(1, state.waterToday?.personalTarget || 6)) * 100));
  const dailyDone = (workoutsToday > 0 || isRestToday ? 1 : 0) + (state.healthLogs.some((h) => h.date === todayISO) ? 1 : 0);
  const dailyPct = Math.min(100, Math.round((dailyDone / 2) * 100));
  const attrMeta = getAttributeMeta(theme);

  // Featured or Recently Viewed Workouts (clickable directly to detail modal!)
  const featuredExercises = useMemo(() => {
    const rec = (state.recentlyViewed || []).map((id) => FULL_EXERCISE_LIBRARY.find((e) => e.id === id)).filter(Boolean);
    if (rec.length >= 4) return rec.slice(0, 4);
    const defaults = ['Push-Up', 'Bodyweight Squat', 'Forearm Plank', 'Cat-Cow Stretch'].map(findExerciseByName).filter(Boolean);
    const merged = [...rec];
    defaults.forEach((d) => { if (!merged.some((m) => m.id === d.id)) merged.push(d); });
    return merged.slice(0, 4);
  }, [state.recentlyViewed]);

  return (
    <div className="space-y-4">
      {/* DASHBOARD HERO: local reference-image slot sits before every quick menu/widget. */}
      <ScrollReveal reducedMotion={reducedMotion}>
        <section className="mra-dashboard-hero relative rounded-3xl overflow-hidden mra-card" aria-label="Dashboard welcome hero">
          {heroImageAvailable && (
            <img src={DASHBOARD_HERO_IMAGE_PATH} alt="" aria-hidden="true" className="mra-dashboard-hero__image" loading="eager" decoding="async" onError={() => setHeroImageAvailable(false)} />
          )}
          <div className="mra-dashboard-hero__overlay" />
          {!heroImageAvailable && <div className="mra-dashboard-hero__asset-note">Foto dashboard belum tersedia. Tambahkan foto referensi ke <code>public/assets/brand/dashboard-reference.webp</code>.</div>}
          <div className="relative z-10 p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="flex items-start gap-4">
              <div className="relative shrink-0">
                <RankEmblem rankId={rank.id} size={68} />
                <span className="absolute -bottom-1.5 -right-1 px-1.5 py-0.5 rounded-md font-display text-[9px] font-bold" style={{ background: 'var(--accent-primary)', color: 'var(--button-text)' }}>
                  LV {progression.level}
                </span>
              </div>
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full mra-pill text-[9px] font-display font-bold tracking-wider uppercase">
                  <Sparkles className="w-3 h-3" /> {APP_NAME} v{APP_VERSION} • {rank.name}
                </div>
                <h2 className="font-display text-lg sm:text-2xl font-extrabold mra-text leading-tight">Halo, {state.profile.name}</h2>
                <p className="text-xs mra-text-secondary max-w-md leading-relaxed">
                  {streakSnap.isTodayActive
                    ? 'Hebat! Aktivitas hari ini sudah tercatat dan menjaga konsistensi sehatmu.'
                    : isRestToday
                    ? 'Mode istirahat terencana aktif — pemulihan menjaga performa jangka panjang.'
                    : 'Mulai sesi ringan hari ini atau jelajahi panduan 160 gerakan lengkap.'}
                </p>
                <div className="flex flex-wrap gap-2 pt-2">
                  <button onClick={() => onStartQuick(WORKOUT_TEMPLATES[0])} className="mra-btn-primary px-4 py-2.5 rounded-xl text-xs font-display font-bold inline-flex items-center gap-1.5">
                    <Play className="w-3.5 h-3.5" /> Mulai Latihan
                  </button>
                  <button onClick={() => onNavigate('planner')} className="mra-btn-ghost px-3.5 py-2.5 rounded-xl text-xs font-medium inline-flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" style={{ color: 'var(--accent-secondary)' }} /> Smart Planner
                  </button>
                  <button onClick={onToggleRestToday} className="mra-btn-ghost px-3.5 py-2.5 rounded-xl text-xs font-medium inline-flex items-center gap-1.5">
                    <Moon className="w-3.5 h-3.5" /> {isRestToday ? 'Batal Rest' : 'Rest Day'}
                  </button>
                </div>
              </div>
            </div>

            <div className="w-full lg:w-64 p-4 rounded-2xl mra-surface-sub backdrop-blur-md space-y-2">
              <div className="flex justify-between text-[11px] font-medium">
                <span className="mra-text-secondary">Progres ke Level {progression.level + 1}</span>
                <span className="font-mono font-bold" style={{ color: 'var(--accent-primary)' }}>{progression.progressPct}%</span>
              </div>
              <div className="w-full h-2.5 rounded-full overflow-hidden" style={{ background: 'var(--border-color)' }}>
                <div className="h-full rounded-full transition-all duration-700" style={{ width: `${progression.progressPct}%`, background: 'var(--button-background)' }} />
              </div>
              <div className="flex justify-between text-[10px] font-mono mra-text-muted">
                <span>{progression.currentLevelExp} / {progression.expToNext} XP</span>
                <span>Total {state.totalExp} XP</span>
              </div>
            </div>
          </div>
        </section>
      </ScrollReveal>

      {/* FIRE STREAK WIDGET */}
      {dc.streak !== false && (
        <ScrollReveal delay={40} reducedMotion={reducedMotion}>
          <button
            type="button"
            onClick={() => onNavigate('streak')}
            className="w-full text-left mra-card mra-card-hover rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            style={{ borderColor: streakSnap.isActiveVisual ? 'color-mix(in srgb, var(--flame-a) 55%, transparent)' : 'var(--border-color)' }}
          >
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0" style={{ background: streakSnap.isActiveVisual ? 'rgba(249,115,22,0.14)' : 'var(--surface-secondary)', border: '1px solid var(--border-color)' }}>
                <StreakFlameIcon active={streakSnap.isActiveVisual} animated={streakSnap.flameAnimationEnabled && !reducedMotion} size={36} theme={theme} />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-display text-sm sm:text-base font-extrabold mra-text">
                    {!streakSnap.trackingEnabled
                      ? 'Fire Streak Nonaktif'
                      : `${streakSnap.currentStreak} ${streakSnap.mode === 'weekly' ? 'Minggu' : 'Hari'} Beruntun`}
                  </span>
                  <span className="text-[9px] font-display font-bold px-2 py-0.5 rounded-full" style={{ background: streakSnap.trackingEnabled ? 'var(--accent-soft)' : 'var(--surface-secondary)', color: streakSnap.trackingEnabled ? 'var(--accent-primary)' : 'var(--text-muted)' }}>
                    {streakSnap.trackingEnabled ? (streakSnap.mode === 'weekly' ? 'WEEKLY' : 'DAILY') : 'PAUSED'}
                  </span>
                </div>
                <p className="text-[11px] mra-text-muted mt-0.5">
                  Terbaik: <strong className="mra-text">{streakSnap.bestStreak}</strong> • Total aktif: <strong className="mra-text">{streakSnap.totalActiveDays} hari</strong> • Minggu ini: {weeklyWorkouts}/{weeklyTarget}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 text-xs font-semibold shrink-0" style={{ color: 'var(--accent-primary)' }}>
              <span>Kelola Streak</span> <ChevronRight className="w-4 h-4" />
            </div>
          </button>
        </ScrollReveal>
      )}

      {/* ANIMATED PROGRESS RINGS */}
      {dc.progressRings !== false && (
        <ScrollReveal delay={70} reducedMotion={reducedMotion}>
          <div className="mra-card rounded-2xl p-4 sm:p-5">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <FeatureIconBadge icon={Gauge} size="sm" />
                <h3 className="text-xs font-display font-bold uppercase tracking-wider mra-text">Ringkasan Progres</h3>
              </div>
              <span className="text-[10px] font-mono mra-text-muted">{todayISO}</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <ProgressRing pct={weeklyPct} color="var(--chart-primary)" label="Target Mingguan" sub={`${weeklyWorkouts}/${weeklyTarget} hari`} reducedMotion={reducedMotion} />
              <ProgressRing pct={dailyPct} color="var(--chart-secondary)" label="Aktivitas Harian" sub={`${dailyDone}/2 selesai`} reducedMotion={reducedMotion} />
              <ProgressRing pct={waterPct} color="var(--chart-tertiary)" label="Hidrasi Santai" sub={`${waterCount}/${state.waterToday?.personalTarget || 6} gelas`} reducedMotion={reducedMotion} />
              <ProgressRing pct={Math.round((unlockedCount / ACHIEVEMENTS_20.length) * 100)} color="var(--chart-quaternary)" label="Achievement" sub={`${unlockedCount}/${ACHIEVEMENTS_20.length} terbuka`} reducedMotion={reducedMotion} />
            </div>
          </div>
        </ScrollReveal>
      )}

      {/* CLICKABLE FEATURED / RECENTLY VIEWED WORKOUTS */}
      {dc.quickWorkouts !== false && (
        <ScrollReveal delay={100} reducedMotion={reducedMotion}>
          <div className="mra-card rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <FeatureIconBadge icon={Dumbbell} color="var(--accent-primary)" size="sm" />
                <div>
                  <h3 className="text-xs font-display font-bold uppercase tracking-wider mra-text">Latihan Populer & Terakhir Dilihat</h3>
                  <p className="text-[10px] mra-text-muted">Klik kartu untuk melihat penjelasan lengkap & demo gerakan</p>
                </div>
              </div>
              <button onClick={() => onNavigate('workout')} className="text-[11px] font-semibold inline-flex items-center gap-0.5 shrink-0" style={{ color: 'var(--accent-primary)' }}>
                160 Gerakan <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
              {featuredExercises.map((ex) => (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => onInspectExercise(ex)}
                  className="text-left p-2.5 rounded-2xl mra-surface-sub hover:border-[var(--accent-primary)] transition-all mra-card-hover flex flex-col gap-2"
                >
                  <ExerciseIllustration category={ex.category} illusType={ex.illusType} equipment={ex.equipment} compact theme={theme} />
                  <div className="px-0.5 space-y-1 flex-1">
                    <div className="text-xs font-bold mra-text truncate">{ex.name}</div>
                    <p className="text-[10px] mra-text-muted line-clamp-2 leading-relaxed">{ex.shortSummary}</p>
                  </div>
                  <div className="px-0.5 flex items-center justify-between text-[10px] font-semibold" style={{ color: 'var(--accent-primary)' }}>
                    <span>Lihat Detail</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </div>
                </button>
              ))}
            </div>
          </div>
        </ScrollReveal>
      )}

      {/* QUICK STATS GRID */}
      <ScrollReveal delay={130} reducedMotion={reducedMotion}>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {dc.weeklyGoal !== false && (
            <div className="mra-card mra-card-hover rounded-2xl p-4 space-y-1.5">
              <div className="flex items-center justify-between"><span className="text-[10px] uppercase tracking-wider mra-text-muted">Total Sesi</span><FeatureIconBadge icon={Dumbbell} size="sm" /></div>
              <div className="font-display text-2xl font-extrabold mra-text"><CountUpValue value={state.workouts.length} reducedMotion={reducedMotion} /></div>
              <div className="text-[10px] mra-text-muted">Tercatat aman lokal</div>
            </div>
          )}
          {dc.bodySummary !== false && (
            <div onClick={() => onNavigate('body')} className="mra-card mra-card-hover rounded-2xl p-4 space-y-1.5 cursor-pointer">
              <div className="flex items-center justify-between"><span className="text-[10px] uppercase tracking-wider mra-text-muted">BMI Terakhir</span><FeatureIconBadge icon={Scale} color="var(--accent-secondary)" size="sm" /></div>
              <div className="font-display text-2xl font-extrabold mra-text">{latestBmi ? latestBmi.bmi : '-'}</div>
              <div className="text-[10px] mra-text-muted truncate">{latestBmi ? latestBmi.label : 'Belum ada data'}</div>
            </div>
          )}
          {dc.recovery !== false && (
            <div onClick={() => onNavigate('nutrition')} className="mra-card mra-card-hover rounded-2xl p-4 space-y-1.5 cursor-pointer">
              <div className="flex items-center justify-between"><span className="text-[10px] uppercase tracking-wider mra-text-muted">Tidur Terakhir</span><FeatureIconBadge icon={Moon} color="var(--success)" size="sm" /></div>
              <div className="font-display text-2xl font-extrabold mra-text">{latestSleep ? `${latestSleep}j` : '-'}</div>
              <div className="text-[10px] mra-text-muted">{state.restDays.length} hari rest tercatat</div>
            </div>
          )}
          {dc.quests !== false && (
            <div onClick={() => onNavigate('quests')} className="mra-card mra-card-hover rounded-2xl p-4 space-y-1.5 cursor-pointer">
              <div className="flex items-center justify-between"><span className="text-[10px] uppercase tracking-wider mra-text-muted">Quest Diklaim</span><FeatureIconBadge icon={ScrollText} color="var(--warning)" size="sm" /></div>
              <div className="font-display text-2xl font-extrabold mra-text"><CountUpValue value={Object.keys(state.claimedQuests || {}).length} reducedMotion={reducedMotion} /></div>
              <div className="text-[10px] mra-text-muted">Klik untuk klaim XP</div>
            </div>
          )}
        </div>
      </ScrollReveal>

      {/* ATTRIBUTES + AI QUICK + RECENT ACTIVITY */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {dc.attributes !== false && (
          <div className="mra-card rounded-2xl p-4 sm:p-5 space-y-3 lg:col-span-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FeatureIconBadge icon={Shield} size="sm" />
                <h3 className="text-xs font-display font-bold uppercase tracking-wider mra-text">5 Atribut Atlet</h3>
              </div>
              <button onClick={() => onNavigate('status')} className="text-[11px] font-semibold" style={{ color: 'var(--accent-primary)' }}>Detail Status →</button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {Object.entries(attrMeta).map(([key, meta]) => {
                const Icon = meta.icon;
                const val = state.attributes[key] || 10;
                const pct = Math.min(100, Math.round((val / 60) * 100));
                return (
                  <div key={key} className="p-3 rounded-xl mra-surface-sub space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-2 font-semibold mra-text">
                        <Icon className="w-4 h-4 shrink-0" style={{ color: meta.color }} /> {meta.label}
                      </span>
                      <span className="font-mono font-bold mra-text">{val}</span>
                    </div>
                    <div className="w-full h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--border-color)' }}>
                      <div className="h-full rounded-full transition-all duration-700" style={{ width: `${pct}%`, background: meta.color }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {dc.aiQuick !== false && (
          <div className="mra-card rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-3">
            <div className="space-y-2.5">
              <div className="flex items-center gap-2.5">
                <FeatureIconBadge icon={Bot} color="var(--accent-primary)" />
                <div>
                  <h3 className="text-xs font-display font-bold mra-text">MRA AI Assistant</h3>
                  <p className="text-[10px] mra-text-muted">Tanya teknik gerakan, gizi, & pemulihan</p>
                </div>
              </div>
              <p className="text-[11px] mra-text-secondary leading-relaxed">
                Bingung gerakan apa itu Push-Up, Plank, atau menu pemulihan hari ini? Tanyakan langsung pada asisten lokal pintar.
              </p>
            </div>
            <div className="flex flex-col gap-2">
              <button onClick={() => onNavigate('ai')} className="w-full mra-btn-primary py-2.5 rounded-xl text-xs font-bold">Buka MRA AI</button>
              <button onClick={() => onNavigate('muscle_map')} className="w-full mra-btn-ghost py-2.5 rounded-xl text-xs font-medium inline-flex items-center justify-center gap-1.5">
                <Layers className="w-3.5 h-3.5" /> Peta Otot Interaktif
              </button>
            </div>
          </div>
        )}
      </div>

      {dc.recentActivity !== false && (
        <div className="mra-card rounded-2xl p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FeatureIconBadge icon={History} size="sm" />
              <h3 className="text-xs font-display font-bold uppercase tracking-wider mra-text">Aktivitas Terbaru</h3>
            </div>
            <button onClick={() => onNavigate('history')} className="text-[11px] font-semibold" style={{ color: 'var(--accent-primary)' }}>Semua Riwayat →</button>
          </div>
          {state.workouts.length === 0 ? (
            <p className="text-xs mra-text-muted py-3 text-center">Belum ada latihan tercatat. Mulai sesi pertamamu untuk membuka Achievement & menyalakan Fire Streak!</p>
          ) : (
            <div className="space-y-2">
              {state.workouts.slice(0, 4).map((w) => (
                <div key={w.id} className="p-3 rounded-xl mra-surface-sub flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <div className="font-semibold mra-text truncate">{w.title}</div>
                    <div className="text-[10px] mra-text-muted">{toLocalISOFromStr(w.date, streakSnap.tz)} • {Math.round((w.durationSec || 0) / 60)} mnt • {w.completedSets || 0} set</div>
                  </div>
                  <span className="font-mono font-bold shrink-0" style={{ color: 'var(--accent-primary)' }}>+{w.expGained || 0} XP</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function StreakView({ state, streakSnap, onUpdateStreak, onToggleRestToday, onRequestPermission, theme, reducedMotion }) {
  const calendarDays = useMemo(() => {
    const out = [];
    for (let i = 34; i >= 0; i--) {
      const iso = shiftDateISO(streakSnap.todayISO, -i);
      out.push({
        iso,
        dayNum: iso.slice(8, 10),
        active: streakSnap.activeSet.has(iso),
        rest: streakSnap.restSet.has(iso),
        isToday: iso === streakSnap.todayISO,
      });
    }
    return out;
  }, [streakSnap]);

  return (
    <div className="space-y-4">
      <div className="mra-card rounded-3xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-5" style={{ background: 'var(--hero-bg)', borderColor: streakSnap.isActiveVisual ? 'color-mix(in srgb, var(--flame-a) 55%, transparent)' : 'var(--border-color)' }}>
        <div className="flex items-center gap-4">
          <div className="w-20 h-20 rounded-3xl flex items-center justify-center shrink-0" style={{ background: streakSnap.isActiveVisual ? 'rgba(249,115,22,0.16)' : 'var(--surface-secondary)', border: '1px solid var(--border-color)' }}>
            <StreakFlameIcon active={streakSnap.isActiveVisual} animated={streakSnap.flameAnimationEnabled && !reducedMotion} size={60} theme={theme} />
          </div>
          <div className="space-y-1">
            <span className="mra-pill text-[9px] font-display font-bold px-2.5 py-0.5 rounded-full">FIRE STREAK • {streakSnap.tz}</span>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold mra-text">
              {streakSnap.trackingEnabled ? `${streakSnap.currentStreak} ${streakSnap.mode === 'weekly' ? 'Minggu' : 'Hari'}` : 'Dijeda'}
            </h2>
            <p className="text-xs mra-text-secondary">
              Rekor terbaik: <strong>{streakSnap.bestStreak}</strong> • Total hari aktif: <strong>{streakSnap.totalActiveDays} hari</strong>
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={onToggleRestToday} className="mra-btn-ghost px-4 py-2.5 rounded-xl text-xs font-medium inline-flex items-center gap-1.5">
            <Moon className="w-4 h-4" /> {streakSnap.isTodayRest ? 'Batalkan Rest Day' : 'Tandai Rest Day'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="mra-card rounded-2xl p-4 sm:p-5 space-y-3">
          <h3 className="text-xs font-display font-bold uppercase tracking-wider mra-text">Kontrol Streak</h3>
          <ToggleSwitch checked={streakSnap.trackingEnabled} onChange={(val) => onUpdateStreak({ trackingEnabled: val, trackingPausedAt: val ? null : new Date().toISOString(), trackingResumedAt: val ? new Date().toISOString() : state.streak.trackingResumedAt })} label="Streak Tracking Aktif" sub="Mematikan tracking tidak akan menghapus riwayat latihan lama." />
          <ToggleSwitch checked={streakSnap.flameAnimationEnabled} onChange={(val) => onUpdateStreak({ flameAnimationEnabled: val })} label="Animasi Api Streak" sub="Nyalakan atau redupkan efek nyala api secara independen." />

          <div className="grid grid-cols-2 gap-2 pt-1">
            <button onClick={() => onUpdateStreak({ mode: 'daily' })} className={`py-2.5 rounded-xl text-xs font-semibold ${streakSnap.mode === 'daily' ? 'mra-btn-primary' : 'mra-btn-ghost'}`}>Mode Harian (Daily)</button>
            <button onClick={() => onUpdateStreak({ mode: 'weekly' })} className={`py-2.5 rounded-xl text-xs font-semibold ${streakSnap.mode === 'weekly' ? 'mra-btn-primary' : 'mra-btn-ghost'}`}>Mode Mingguan (Weekly)</button>
          </div>

          <div className="space-y-1.5 pt-1">
            <label className="text-[11px] mra-text-secondary font-medium">Target Konsistensi Mingguan: {streakSnap.weeklyGoalDays} hari / minggu</label>
            <input type="range" min={1} max={7} value={streakSnap.weeklyGoalDays} onChange={(e) => onUpdateStreak({ weeklyGoalDays: Number(e.target.value) })} className="w-full accent-sky-500" />
          </div>

          <div className="space-y-1 pt-1">
            <label className="text-[11px] mra-text-secondary font-medium">Zona Waktu Streak</label>
            <select value={streakSnap.tz} onChange={(e) => onUpdateStreak({ timezone: e.target.value })} className="w-full mra-input rounded-xl px-3 py-2 text-xs">
              {TIMEZONE_OPTIONS.map((opt) => <option key={opt.id} value={opt.id}>{opt.label}</option>)}
            </select>
          </div>
        </div>

        <div className="mra-card rounded-2xl p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-display font-bold uppercase tracking-wider mra-text">Kalender 35 Hari Terakhir</h3>
            <span className="text-[10px] mra-text-muted">{streakSnap.thisWeekActiveDays}/{streakSnap.weeklyGoalDays} minggu ini</span>
          </div>
          <div className="grid grid-cols-7 gap-1.5">
            {calendarDays.map((d) => (
              <div
                key={d.iso}
                title={`${d.iso} — ${d.active ? 'Aktif Latihan' : d.rest ? 'Rest Day Terencana' : 'Tidak ada catatan'}`}
                className="aspect-square rounded-lg flex flex-col items-center justify-center text-[10px] font-mono border transition-transform hover:scale-105"
                style={{
                  background: d.active ? 'rgba(249,115,22,0.22)' : d.rest ? 'var(--success-soft)' : 'var(--surface-secondary)',
                  borderColor: d.isToday ? 'var(--accent-primary)' : d.active ? 'var(--flame-a)' : d.rest ? 'var(--success)' : 'var(--border-color)',
                  color: d.active ? 'var(--flame-a)' : d.rest ? 'var(--success)' : 'var(--text-muted)',
                  fontWeight: d.active || d.isToday ? 700 : 400,
                }}
              >
                {d.dayNum}
              </div>
            ))}
          </div>
          <div className="flex items-center gap-4 text-[10px] mra-text-muted pt-1 flex-wrap">
            <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm" style={{ background: 'var(--flame-a)' }} /> Aktif Latihan</span>
            <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm" style={{ background: 'var(--success)' }} /> Rest Day (Aman)</span>
            <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm border" style={{ borderColor: 'var(--accent-primary)' }} /> Hari Ini</span>
          </div>
        </div>
      </div>

      <div className="mra-card rounded-2xl p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h3 className="text-xs font-display font-bold uppercase tracking-wider mra-text">Milestone Api & Notifikasi</h3>
          <button onClick={onRequestPermission} className="mra-btn-ghost px-3 py-1.5 rounded-lg text-[10px] font-medium inline-flex items-center gap-1">
            <Bell className="w-3 h-3" /> Izin Notifikasi ({state.streak.notificationPermission})
          </button>
        </div>
        <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
          {STREAK_MILESTONES.map((ms) => {
            const reached = streakSnap.bestStreak >= ms;
            return (
              <div key={ms} className="p-2.5 rounded-xl text-center border transition-all" style={{ background: reached ? 'rgba(249,115,22,0.14)' : 'var(--surface-secondary)', borderColor: reached ? 'var(--flame-a)' : 'var(--border-color)' }}>
                <Flame className="w-4 h-4 mx-auto mb-1" style={{ color: reached ? 'var(--flame-a)' : 'var(--text-muted)' }} />
                <div className="font-display text-xs font-bold mra-text">{ms}</div>
                <div className="text-[9px] mra-text-muted">{reached ? 'Tercapai' : 'Terkunci'}</div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// Upgraded Workout View: Short Description RIGHT on every card + 100% Bug-Free Click Handling + Clickable Template Chips!
function WorkoutView({ state, onStart, onInspectExercise, onToggleFav, onSaveCustomTemplate, onDeleteCustomTemplate, onUpdateSettings, theme }) {
  const [cat, setCat] = useState('All');
  const [eqFilter, setEqFilter] = useState('All');
  const [diffFilter, setDiffFilter] = useState('All');
  const [envFilter, setEnvFilter] = useState('All');
  const [query, setQuery] = useState('');
  const [onlyFav, setOnlyFav] = useState(false);
  const [activeCollection, setActiveCollection] = useState('');
  const [customTitle, setCustomTitle] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);
  const [showBuilder, setShowBuilder] = useState(false);
  const viewMode = state.settings.exerciseViewMode || 'grid';

  const equipments = ['All', 'Bodyweight', 'Dumbbell', 'Barbell', 'Cable', 'Machine', 'Band', 'Rope'];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return FULL_EXERCISE_LIBRARY.filter((ex) => {
      if (activeCollection === 'col-home' && !ex.noEquipment) return false;
      if (activeCollection === 'col-beginner' && ex.difficulty !== 'Beginner') return false;
      if (activeCollection === 'col-mobility' && ex.category !== 'Mobility') return false;
      if (activeCollection === 'col-core' && ex.category !== 'Core') return false;
      if (cat !== 'All' && ex.category !== cat) return false;
      if (eqFilter !== 'All' && ex.equipment !== eqFilter) return false;
      if (diffFilter !== 'All' && ex.difficulty !== diffFilter) return false;
      if (envFilter !== 'All' && ex.environment !== envFilter && ex.environment !== 'both') return false;
      if (onlyFav && !(state.favoriteExercises || []).includes(ex.id)) return false;
      if (q && !`${ex.name} ${ex.targetMuscle} ${ex.category} ${ex.equipment} ${ex.whatIsIt}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [cat, eqFilter, diffFilter, envFilter, query, onlyFav, activeCollection, state.favoriteExercises]);

  const handleSaveTemplate = () => {
    const title = customTitle.trim();
    if (!title || selectedIds.length === 0) return;
    onSaveCustomTemplate({ id: `ctpl-${Date.now()}`, title, exerciseIds: selectedIds });
    setCustomTitle(''); setSelectedIds([]); setShowBuilder(false);
  };

  return (
    <div className="space-y-4">
      {/* Header Card */}
      <div className="mra-card rounded-3xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4" style={{ background: 'var(--hero-bg)' }}>
        <div className="space-y-1">
          <span className="mra-pill text-[9px] font-display font-bold px-2.5 py-0.5 rounded-full">LIBRARY v{APP_VERSION} • {FULL_EXERCISE_LIBRARY.length} GERAKAN UNIK</span>
          <h2 className="font-display text-lg sm:text-xl font-extrabold mra-text">Workout Studio & Panduan Lengkap</h2>
          <p className="text-xs mra-text-secondary max-w-xl">Setiap gerakan dilengkapi keterangan &quot;Apa Itu?&quot;, ilustrasi anatomi multi-tahap, manfaat, tempo, dan tips aman. Klik kartu mana saja untuk detail lengkap.</p>
        </div>
        <button onClick={() => setShowBuilder(!showBuilder)} className="mra-btn-primary px-4 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 shrink-0">
          <Plus className="w-4 h-4" /> Buat Template Sendiri
        </button>
      </div>

      {/* Custom Builder */}
      {showBuilder && (
        <div className="mra-card rounded-2xl p-4 sm:p-5 space-y-3" style={{ borderColor: 'var(--accent-border)' }}>
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-display font-bold mra-text">Rancang Program Kustom ({selectedIds.length} latihan dipilih)</h3>
            <button onClick={() => setShowBuilder(false)} className="p-1.5 rounded-lg mra-surface-sub"><X className="w-3.5 h-3.5" /></button>
          </div>
          <input value={customTitle} onChange={(e) => setCustomTitle(e.target.value)} placeholder="Nama program (contoh: Latihan Pagi Rumah)" className="w-full mra-input rounded-xl px-3 py-2 text-xs" />
          <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
            {selectedIds.map((id) => {
              const ex = FULL_EXERCISE_LIBRARY.find((e) => e.id === id);
              return ex ? (
                <button key={id} onClick={() => setSelectedIds((prev) => prev.filter((x) => x !== id))} className="px-2 py-1 rounded-lg text-[10px] mra-pill inline-flex items-center gap-1">
                  {ex.name} <X className="w-3 h-3" />
                </button>
              ) : null;
            })}
          </div>
          <button disabled={!customTitle.trim() || selectedIds.length === 0} onClick={handleSaveTemplate} className="mra-btn-primary px-4 py-2 rounded-xl text-xs font-bold disabled:opacity-45">Simpan Template</button>
        </div>
      )}

      {/* Templates with Clickable Exercise Chips! */}
      <div className="space-y-2.5">
        <div className="flex items-center gap-2">
          <FeatureIconBadge icon={Layers} size="sm" />
          <h3 className="text-xs font-display font-bold uppercase tracking-wider mra-text">Template Program Siap Pakai</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {WORKOUT_TEMPLATES.map((tpl) => {
            const exObjs = tpl.exerciseNames.map(findExerciseByName).filter(Boolean);
            return (
              <div key={tpl.id} className="mra-card mra-card-hover rounded-2xl p-4 flex flex-col justify-between gap-3">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="mra-pill text-[9px] font-display font-bold px-2 py-0.5 rounded-full">{tpl.level}</span>
                    <span className="text-[10px] font-mono mra-text-muted">{tpl.duration}</span>
                  </div>
                  <h4 className="font-display text-sm font-bold mra-text">{tpl.title}</h4>
                  <p className="text-[11px] mra-text-secondary leading-relaxed">{tpl.desc}</p>
                  <div className="flex flex-wrap gap-1 pt-0.5">
                    {exObjs.map((ex) => (
                      <button
                        key={ex.id}
                        type="button"
                        onClick={() => onInspectExercise(ex)}
                        className="px-2 py-0.5 rounded-md text-[9px] mra-surface-sub mra-text-secondary hover:border-[var(--accent-primary)] hover:mra-text transition-colors"
                        title={`Klik untuk melihat detail ${ex.name}`}
                      >
                        {ex.name}
                      </button>
                    ))}
                  </div>
                </div>
                <button onClick={() => onStart(exObjs, tpl.title)} className="w-full mra-btn-primary py-2.5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5">
                  <Play className="w-3.5 h-3.5" /> Mulai Program
                </button>
              </div>
            );
          })}
          {(state.customTemplates || []).map((ct) => {
            const exObjs = (ct.exerciseIds || []).map((id) => FULL_EXERCISE_LIBRARY.find((e) => e.id === id)).filter(Boolean);
            return (
              <div key={ct.id} className="mra-card rounded-2xl p-4 flex flex-col justify-between gap-3" style={{ borderColor: 'var(--accent-border)' }}>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="mra-pill text-[9px] font-bold px-2 py-0.5 rounded-full">KUSTOM</span>
                    <button onClick={() => onDeleteCustomTemplate(ct.id)} className="text-rose-400 hover:text-rose-300"><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                  <h4 className="font-display text-sm font-bold mra-text">{ct.title}</h4>
                  <div className="flex flex-wrap gap-1">
                    {exObjs.map((ex) => (
                      <button key={ex.id} type="button" onClick={() => onInspectExercise(ex)} className="px-2 py-0.5 rounded-md text-[9px] mra-surface-sub mra-text-secondary hover:border-[var(--accent-primary)]">
                        {ex.name}
                      </button>
                    ))}
                  </div>
                </div>
                <button onClick={() => onStart(exObjs, ct.title)} className="w-full mra-btn-primary py-2.5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5">
                  <Play className="w-3.5 h-3.5" /> Mulai Kustom
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Collections */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {WORKOUT_COLLECTIONS.map((col) => {
          const active = activeCollection === col.id;
          const Icon = col.icon;
          return (
            <button key={col.id} onClick={() => setActiveCollection(active ? '' : col.id)} className="text-left p-3.5 rounded-2xl mra-card transition-all flex items-start gap-2.5" style={{ borderColor: active ? col.color : 'var(--border-color)', background: active ? `${col.color}18` : 'var(--card-background)' }}>
              <FeatureIconBadge icon={Icon} color={col.color} size="sm" />
              <div className="min-w-0">
                <div className="text-xs font-bold mra-text truncate">{col.title}</div>
                <div className="text-[10px] mra-text-muted mt-0.5 line-clamp-1">{col.desc}</div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Search & Filters */}
      <div className="mra-card rounded-2xl p-3.5 sm:p-4 space-y-3">
        <div className="flex flex-wrap gap-2 items-center">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 absolute left-3 top-2.5 mra-text-muted" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cari nama gerakan (cth: Push-Up), otot, atau penjelasan..." className="w-full mra-input rounded-xl pl-9 pr-3 py-2 text-xs" />
          </div>
          <select value={eqFilter} onChange={(e) => setEqFilter(e.target.value)} className="mra-input rounded-xl px-2.5 py-2 text-xs">
            {equipments.map((eq) => <option key={eq} value={eq}>{eq === 'All' ? 'Semua Alat' : eq}</option>)}
          </select>
          <select value={diffFilter} onChange={(e) => setDiffFilter(e.target.value)} className="mra-input rounded-xl px-2.5 py-2 text-xs">
            <option value="All">Semua Level</option>
            <option value="Beginner">Beginner</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Advanced">Advanced</option>
          </select>
          <select value={envFilter} onChange={(e) => setEnvFilter(e.target.value)} className="mra-input rounded-xl px-2.5 py-2 text-xs">
            <option value="All">Rumah & Gym</option>
            <option value="home">Rumah</option>
            <option value="gym">Gym</option>
          </select>
          <button onClick={() => setOnlyFav(!onlyFav)} className={`px-3 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1 ${onlyFav ? 'mra-btn-primary' : 'mra-btn-ghost'}`}>
            <Star className="w-3.5 h-3.5" fill={onlyFav ? 'currentColor' : 'none'} /> Favorit
          </button>
          <div className="flex rounded-xl overflow-hidden border mra-border">
            <button onClick={() => onUpdateSettings({ exerciseViewMode: 'grid' })} className="p-2" style={{ background: viewMode === 'grid' ? 'var(--accent-soft)' : 'transparent', color: viewMode === 'grid' ? 'var(--accent-primary)' : 'var(--text-muted)' }} aria-label="Tampilan Grid"><LayoutGrid className="w-4 h-4" /></button>
            <button onClick={() => onUpdateSettings({ exerciseViewMode: 'list' })} className="p-2" style={{ background: viewMode === 'list' ? 'var(--accent-soft)' : 'transparent', color: viewMode === 'list' ? 'var(--accent-primary)' : 'var(--text-muted)' }} aria-label="Tampilan List"><List className="w-4 h-4" /></button>
          </div>
        </div>
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {['All', ...CATEGORIES].map((c) => (
            <button key={c} onClick={() => setCat(c)} className={`px-3 py-1.5 rounded-full text-[11px] font-semibold shrink-0 transition-all ${cat === c ? 'mra-btn-primary' : 'mra-btn-ghost'}`}>
              {c === 'All' ? 'Semua (160)' : CATEGORY_LABELS[c]}
            </button>
          ))}
        </div>
      </div>

      {/* Results Count */}
      <div className="text-[11px] mra-text-muted px-1">Menampilkan <strong className="mra-text">{filtered.length}</strong> latihan • Klik kartu atau judul untuk membuka penjelasan lengkap</div>

      {/* Exercise Cards */}
      {filtered.length === 0 ? (
        <EmptyStateCard variant="empty_workouts" title="Tidak Ada Latihan Ditemukan" description="Ubah kata kunci pencarian atau reset filter untuk melihat seluruh 160 gerakan." ctaLabel="Reset Filter" onAction={() => { setCat('All'); setEqFilter('All'); setDiffFilter('All'); setEnvFilter('All'); setQuery(''); setOnlyFav(false); setActiveCollection(''); }} theme={theme} />
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
          {filtered.map((ex) => {
            const isFav = (state.favoriteExercises || []).includes(ex.id);
            const inBuilder = selectedIds.includes(ex.id);
            return (
              <div
                key={ex.id}
                onClick={() => onInspectExercise(ex)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onInspectExercise(ex); } }}
                className="mra-card mra-card-hover rounded-2xl p-3 flex flex-col gap-2.5 cursor-pointer text-left"
              >
                <ExerciseIllustration category={ex.category} illusType={ex.illusType} equipment={ex.equipment} compact theme={theme} />
                <div className="flex-1 space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="text-xs font-bold mra-text leading-snug">{ex.name}</h4>
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); onToggleFav(ex.id); }}
                      className="shrink-0 p-1 rounded-lg hover:bg-white/5"
                      aria-label={`Favorit ${ex.name}`}
                    >
                      <Star className="w-3.5 h-3.5" fill={isFav ? 'var(--warning)' : 'none'} style={{ color: isFav ? 'var(--warning)' : 'var(--text-muted)' }} />
                    </button>
                  </div>
                  <div className="text-[10px] font-medium" style={{ color: 'var(--accent-primary)' }}>{ex.targetMuscle}</div>
                  {/* Direct description snippet on card so users see what every WO is! */}
                  <p className="text-[10px] mra-text-secondary leading-relaxed line-clamp-2">{ex.shortSummary}</p>
                  <div className="flex flex-wrap gap-1 pt-0.5">
                    <span className="text-[9px] px-1.5 py-0.5 rounded mra-surface-sub mra-text-muted">{ex.difficulty}</span>
                    <span className="text-[9px] px-1.5 py-0.5 rounded mra-surface-sub mra-text-muted">{ex.prescription}</span>
                  </div>
                </div>
                <div className="flex gap-1.5 pt-1" onClick={(e) => e.stopPropagation()}>
                  {showBuilder && (
                    <button type="button" onClick={() => setSelectedIds((p) => p.includes(ex.id) ? p.filter((x) => x !== ex.id) : [...p, ex.id])} className={`px-2 py-1.5 rounded-lg text-[10px] font-semibold ${inBuilder ? 'mra-btn-primary' : 'mra-btn-ghost'}`}>
                      {inBuilder ? '✓' : '+'}
                    </button>
                  )}
                  <button type="button" onClick={() => onInspectExercise(ex)} className="flex-1 mra-btn-ghost py-1.5 rounded-lg text-[10px] font-semibold inline-flex items-center justify-center gap-1">
                    <Info className="w-3 h-3" /> Detail
                  </button>
                  <button type="button" onClick={() => onStart([ex], ex.name)} className="flex-1 mra-btn-primary py-1.5 rounded-lg text-[10px] font-bold inline-flex items-center justify-center gap-1">
                    <Play className="w-3 h-3" /> Mulai
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((ex) => (
            <div
              key={ex.id}
              onClick={() => onInspectExercise(ex)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onInspectExercise(ex); } }}
              className="mra-card mra-card-hover rounded-2xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer"
            >
              <div className="min-w-0 space-y-0.5 flex-1">
                <div className="text-xs font-bold mra-text truncate">{ex.name}</div>
                <div className="text-[10px] mra-text-muted">{ex.category} • {ex.targetMuscle} • {ex.equipment} • {ex.difficulty}</div>
                <div className="text-[10px] mra-text-secondary line-clamp-1">{ex.shortSummary}</div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                <button type="button" onClick={() => onInspectExercise(ex)} className="mra-btn-ghost px-3 py-1.5 rounded-lg text-[10px] font-semibold inline-flex items-center gap-1">
                  <Info className="w-3 h-3" /> Detail
                </button>
                <button type="button" onClick={() => onStart([ex], ex.name)} className="mra-btn-primary px-3 py-1.5 rounded-lg text-[10px] font-bold inline-flex items-center gap-1">
                  <Play className="w-3 h-3" /> Mulai
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function MuscleMapView({ onInspectExercise, onStart, theme }) {
  const [view, setView] = useState('front');
  const [selectedId, setSelectedId] = useState('chest');
  const selectedMeta = MUSCLE_GROUPS.find((m) => m.id === selectedId) || MUSCLE_GROUPS[0];
  const matched = useMemo(() => {
    const primary = [];
    const secondary = [];
    FULL_EXERCISE_LIBRARY.forEach((ex) => {
      if (ex.muscleIds?.primary?.includes(selectedId)) primary.push(ex);
      else if (ex.muscleIds?.secondary?.includes(selectedId)) secondary.push(ex);
    });
    return { primary, secondary };
  }, [selectedId]);

  return (
    <div className="space-y-4">
      <div className="mra-card rounded-3xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3" style={{ background: 'var(--hero-bg)' }}>
        <div className="flex items-center gap-3">
          <FeatureIconBadge icon={Layers} size="lg" />
          <div>
            <h2 className="font-display text-lg font-extrabold mra-text">Interactive Muscle Map</h2>
            <p className="text-xs mra-text-secondary">Ketuk area otot pada diagram depan atau belakang untuk melihat gerakan yang melatihnya.</p>
          </div>
        </div>
        <div className="flex gap-1.5">
          <button onClick={() => setView('front')} className={`px-4 py-2 rounded-xl text-xs font-semibold ${view === 'front' ? 'mra-btn-primary' : 'mra-btn-ghost'}`}>Tampak Depan</button>
          <button onClick={() => setView('back')} className={`px-4 py-2 rounded-xl text-xs font-semibold ${view === 'back' ? 'mra-btn-primary' : 'mra-btn-ghost'}`}>Tampak Belakang</button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 mra-card rounded-2xl p-5 flex flex-col items-center gap-4">
          <HumanMuscleMap view={view} selectedId={selectedId} onSelectMuscle={setSelectedId} theme={theme} />
          <div className="flex flex-wrap gap-1.5 justify-center">
            {MUSCLE_GROUPS.filter((m) => m.view === view || m.view === 'both').map((mg) => (
              <button key={mg.id} onClick={() => setSelectedId(mg.id)} className={`px-2.5 py-1 rounded-lg text-[10px] font-semibold ${selectedId === mg.id ? 'mra-btn-primary' : 'mra-btn-ghost'}`}>
                {mg.label}
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-7 mra-card rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <span className="text-[9px] font-display uppercase tracking-wider mra-text-muted">Otot Dipilih</span>
              <h3 className="font-display text-base font-bold mra-text">{selectedMeta.label}</h3>
            </div>
            {matched.primary.length > 0 && (
              <button onClick={() => onStart(matched.primary.slice(0, 4), `Fokus ${selectedMeta.label}`)} className="mra-btn-primary px-3.5 py-2 rounded-xl text-[11px] font-bold inline-flex items-center gap-1">
                <Play className="w-3.5 h-3.5" /> Latih Otot Ini
              </button>
            )}
          </div>
          <div className="space-y-2">
            <div className="text-[11px] font-semibold" style={{ color: 'var(--accent-primary)' }}>Gerakan Utama ({matched.primary.length})</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto pr-1">
              {matched.primary.map((ex) => (
                <button key={ex.id} onClick={() => onInspectExercise(ex)} className="text-left p-2.5 rounded-xl mra-surface-sub hover:border-[var(--accent-primary)] transition-all">
                  <div className="text-xs font-semibold mra-text truncate">{ex.name}</div>
                  <div className="text-[10px] mra-text-muted truncate">{ex.equipment} • {ex.difficulty}</div>
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <div className="text-[11px] font-semibold" style={{ color: 'var(--accent-secondary)' }}>Otot Pendukung ({matched.secondary.length})</div>
            <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto">
              {matched.secondary.slice(0, 12).map((ex) => (
                <button key={ex.id} onClick={() => onInspectExercise(ex)} className="px-2.5 py-1 rounded-lg mra-btn-ghost text-[10px] font-medium">
                  {ex.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function SmartPlannerView({ state, onStart, onSavePlan, onDeletePlan, onInspectExercise }) {
  const [goal, setGoal] = useState('Balanced Fitness');
  const [env, setEnv] = useState('home');
  const [minutes, setMinutes] = useState(state.profile.preferredMinutes || 30);
  const [energy, setEnergy] = useState('Normal');
  const [generated, setGenerated] = useState(null);

  const recommendedToday = useMemo(() => {
    const lastW = state.workouts[0];
    const recentCats = lastW?.categories || [];
    const pick = FULL_EXERCISE_LIBRARY.filter((e) => !recentCats.includes(e.category) && e.environment !== 'gym').slice(0, 4);
    return pick.length >= 3 ? pick : FULL_EXERCISE_LIBRARY.filter((e) => e.category === 'Mobility').slice(0, 4);
  }, [state.workouts]);

  const generatePlan = () => {
    let pool = FULL_EXERCISE_LIBRARY.filter((ex) => env === 'both' || ex.environment === env || ex.environment === 'both');
    if (energy === 'Lelah') pool = pool.filter((ex) => ex.category === 'Mobility' || ex.difficulty === 'Beginner');
    else if (goal === 'Cardio & Stamina') pool = pool.filter((ex) => ex.category === 'Cardio' || ex.category === 'Core' || ex.category === 'Legs');
    else if (goal === 'Mobility & Recovery') pool = pool.filter((ex) => ex.category === 'Mobility' || ex.category === 'Core');
    else if (goal === 'Upper Strength') pool = pool.filter((ex) => ['Chest', 'Back', 'Shoulder', 'Arms'].includes(ex.category));
    const count = minutes <= 15 ? 3 : minutes <= 30 ? 4 : minutes <= 45 ? 5 : 6;
    const chosen = pool.slice(0, count);
    setGenerated({
      id: `plan-${Date.now()}`,
      title: `${goal} (${minutes} mnt)`,
      goal, env, minutes, energy,
      exercises: chosen,
      note: energy === 'Lelah' ? 'Intensitas ringan agar tubuh tetap bergerak nyaman & cepat pulih.' : 'Fokus pada teknik rapi, napas teratur, dan waktu istirahat cukup.',
    });
  };

  return (
    <div className="space-y-4">
      <div className="mra-card rounded-3xl p-5 flex items-center gap-3.5" style={{ background: 'var(--hero-bg)' }}>
        <FeatureIconBadge icon={Sparkles} size="lg" />
        <div>
          <h2 className="font-display text-lg font-extrabold mra-text">Smart Workout Planner & Rekomendasi</h2>
          <p className="text-xs mra-text-secondary">Rancang jadwal aman berbasis energi, durasi, dan ruang latihan tanpa memaksakan tubuh.</p>
        </div>
      </div>

      <div className="mra-card rounded-2xl p-4 sm:p-5 space-y-3" style={{ borderColor: 'var(--accent-border)' }}>
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <span className="mra-pill text-[9px] font-bold px-2.5 py-0.5 rounded-full">REKOMENDASI ADAPTIF HARI INI</span>
            <h3 className="text-sm font-display font-bold mra-text mt-1">Variasi Seimbang dari Sesi Terakhir</h3>
          </div>
          <button onClick={() => onStart(recommendedToday, 'Rekomendasi Hari Ini')} className="mra-btn-primary px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5">
            <Play className="w-3.5 h-3.5" /> Mulai Rekomendasi
          </button>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {recommendedToday.map((ex) => (
            <button key={ex.id} onClick={() => onInspectExercise(ex)} className="text-left p-2.5 rounded-xl mra-surface-sub hover:border-[var(--accent-primary)] transition-all">
              <div className="text-[11px] font-semibold mra-text truncate">{ex.name}</div>
              <div className="text-[10px] mra-text-muted">{ex.category} • {ex.prescription}</div>
            </button>
          ))}
        </div>
      </div>

      <div className="mra-card rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="space-y-1">
            <label className="text-[10px] mra-text-muted uppercase tracking-wider">Fokus Latihan</label>
            <select value={goal} onChange={(e) => setGoal(e.target.value)} className="w-full mra-input rounded-xl px-3 py-2">
              <option>Balanced Fitness</option>
              <option>Upper Strength</option>
              <option>Cardio & Stamina</option>
              <option>Mobility & Recovery</option>
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-[10px] mra-text-muted uppercase tracking-wider">Lokasi</label>
            <select value={env} onChange={(e) => setEnv(e.target.value)} className="w-full mra-input rounded-xl px-3 py-2">
              <option value="home">Rumah</option>
              <option value="gym">Gym</option>
              <option value="both">Keduanya</option>
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-[10px] mra-text-muted uppercase tracking-wider">Durasi ({minutes} mnt)</label>
            <input type="range" min={15} max={60} step={5} value={minutes} onChange={(e) => setMinutes(Number(e.target.value))} className="w-full accent-sky-500 mt-2" />
          </div>
          <div className="space-y-1">
            <label className="text-[10px] mra-text-muted uppercase tracking-wider">Kondisi Energi</label>
            <select value={energy} onChange={(e) => setEnergy(e.target.value)} className="w-full mra-input rounded-xl px-3 py-2">
              <option value="Segar">Segar</option>
              <option value="Normal">Normal</option>
              <option value="Lelah">Lelah / Butuh Ringan</option>
            </select>
          </div>
        </div>
        <button onClick={generatePlan} className="mra-btn-primary px-5 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5">
          <Sparkles className="w-4 h-4" /> Buat Rencana Latihan
        </button>

        {generated && (
          <div className="p-4 rounded-2xl mra-surface-sub space-y-3" style={{ borderColor: 'var(--accent-border)' }}>
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div>
                <h4 className="font-display text-sm font-bold mra-text">{generated.title}</h4>
                <p className="text-[11px] mra-text-muted">{generated.note}</p>
              </div>
              <div className="flex gap-2">
                <button onClick={() => onSavePlan({ id: generated.id, title: generated.title, exerciseIds: generated.exercises.map((e) => e.id), createdAt: new Date().toISOString() })} className="mra-btn-ghost px-3 py-2 rounded-xl text-[11px] font-semibold">Simpan</button>
                <button onClick={() => onStart(generated.exercises, generated.title)} className="mra-btn-primary px-3.5 py-2 rounded-xl text-[11px] font-bold">Mulai Sekarang</button>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {generated.exercises.map((ex, i) => (
                <button key={ex.id} onClick={() => onInspectExercise(ex)} className="text-left p-2.5 rounded-xl mra-card flex items-center justify-between hover:border-[var(--accent-primary)] transition-all">
                  <div>
                    <div className="text-xs font-semibold mra-text">{i + 1}. {ex.name}</div>
                    <div className="text-[10px] mra-text-muted">{ex.prescription} • Istirahat {ex.restSec}d</div>
                  </div>
                  <ChevronRight className="w-4 h-4 mra-text-muted" />
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {(state.workoutPlans || []).length > 0 && (
        <div className="mra-card rounded-2xl p-4 sm:p-5 space-y-2.5">
          <h3 className="text-xs font-display font-bold uppercase tracking-wider mra-text">Rencana Tersimpan</h3>
          {state.workoutPlans.map((pl) => {
            const exObjs = (pl.exerciseIds || []).map((id) => FULL_EXERCISE_LIBRARY.find((e) => e.id === id)).filter(Boolean);
            return (
              <div key={pl.id} className="p-3 rounded-xl mra-surface-sub flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-semibold mra-text truncate">{pl.title}</div>
                  <div className="text-[10px] mra-text-muted">{exObjs.length} gerakan</div>
                </div>
                <div className="flex gap-1.5">
                  <button onClick={() => onStart(exObjs, pl.title)} className="mra-btn-primary px-3 py-1.5 rounded-lg text-[10px] font-bold">Mulai</button>
                  <button onClick={() => onDeletePlan(pl.id)} className="mra-btn-ghost p-1.5 rounded-lg text-rose-400"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 14. VIEWS: STATUS, QUESTS, DUNGEONS, ACHIEVEMENTS, INVENTORY
// ============================================================================
function StatusView({ state, progression, rank, theme }) {
  const attrMeta = getAttributeMeta(theme);
  const radarData = Object.entries(attrMeta).map(([k, meta]) => ({ attr: meta.label, value: state.attributes[k] || 10, fullMark: 100 }));
  const equippedTitle = INVENTORY_DEFINITIONS.find((i) => i.id === state.equipped?.title)?.name || 'Awakened Trainee';

  return (
    <div className="space-y-4">
      <div className="relative rounded-3xl overflow-hidden mra-card mra-hero-shimmer p-5 sm:p-6" style={{ background: 'var(--hero-bg)', borderColor: 'var(--accent-border)' }}>
        <div className="absolute inset-0 opacity-60 pointer-events-none"><SceneArtwork variant="status" className="w-full h-full" theme={theme} /></div>
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center gap-5">
          <RankEmblem rankId={rank.id} size={86} />
          <div className="space-y-1 flex-1">
            <span className="mra-pill text-[9px] font-display font-bold px-2.5 py-0.5 rounded-full">{equippedTitle}</span>
            <h2 className="font-display text-xl sm:text-2xl font-extrabold mra-text">{state.profile.name}</h2>
            <p className="text-xs mra-text-secondary">Level {progression.level} • {rank.name} — {rank.desc}</p>
            <div className="pt-2 max-w-md space-y-1">
              <div className="w-full h-2.5 rounded-full overflow-hidden" style={{ background: 'var(--border-color)' }}>
                <div className="h-full rounded-full transition-all duration-700" style={{ width: `${progression.progressPct}%`, background: 'var(--button-background)' }} />
              </div>
              <div className="flex justify-between text-[10px] font-mono mra-text-muted">
                <span>{progression.currentLevelExp} / {progression.expToNext} XP</span>
                <span>Total: {state.totalExp} XP</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="mra-card rounded-2xl p-4 sm:p-5 space-y-3">
          <h3 className="text-xs font-display font-bold uppercase tracking-wider mra-text">Radar 5 Atribut</h3>
          <div className="h-64 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData}>
                <PolarGrid stroke={theme.tokens['--chart-grid']} />
                <PolarAngleAxis dataKey="attr" tick={{ fill: theme.tokens['--text-secondary'], fontSize: 11 }} />
                <PolarRadiusAxis domain={[0, 60]} tick={false} axisLine={false} />
                <Radar dataKey="value" stroke={theme.tokens['--chart-primary']} fill={theme.tokens['--chart-primary']} fillOpacity={0.34} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="mra-card rounded-2xl p-4 sm:p-5 space-y-3">
          <h3 className="text-xs font-display font-bold uppercase tracking-wider mra-text">Penjelasan Atribut & Rank Ladder</h3>
          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {PROGRESSION_CONFIG.ranks.map((r) => {
              const unlocked = progression.level >= r.minLevel;
              return (
                <div key={r.id} className="p-2.5 rounded-xl mra-surface-sub flex items-center justify-between gap-2 text-xs" style={{ opacity: unlocked ? 1 : 0.55 }}>
                  <div className="flex items-center gap-2.5">
                    <RankEmblem rankId={r.id} size={34} />
                    <div>
                      <div className="font-display font-bold mra-text">{r.name}</div>
                      <div className="text-[10px] mra-text-muted">{r.desc}</div>
                    </div>
                  </div>
                  <span className="text-[10px] font-mono font-bold shrink-0" style={{ color: unlocked ? 'var(--success)' : 'var(--text-muted)' }}>Lv {r.minLevel}+</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

function QuestView({ state, streakSnap, onClaimQuest, onCompleteManualQuest, onAddCustomQuest, onDeleteCustomQuest }) {
  const [title, setTitle] = useState('');
  const [target, setTarget] = useState(1);
  const [exp, setExp] = useState(25);
  const todayISO = streakSnap.todayISO;

  const getMetricValue = (metric, qId) => {
    if (metric === 'workoutsToday') return state.workouts.filter((w) => toLocalISOFromStr(w.date, streakSnap.tz) === todayISO).length;
    if (metric === 'workoutsWeek') return streakSnap.thisWeekActiveDays;
    if (metric === 'totalWorkouts') return state.workouts.length;
    if (metric === 'restDay') return streakSnap.isTodayRest ? 1 : 0;
    if (metric === 'measurementsLogged') return state.measurements.length;
    if (metric === 'uniqueCategories') return new Set(state.workouts.flatMap((w) => w.categories || [])).size;
    if (metric === 'manualOrHealth') return (state.manualQuestProgress?.[qId] || 0) + (state.healthLogs.some((h) => h.date === todayISO) ? 1 : 0);
    return state.manualQuestProgress?.[qId] || 0;
  };

  const allQuests = [...QUEST_DEFINITIONS, ...(state.customQuests || [])];

  const handleAddCustom = (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAddCustomQuest({ id: `cq-${Date.now()}`, type: 'Custom Quest', title: title.trim(), desc: 'Target kebiasaan pribadi.', difficulty: 'Custom', target: Number(target) || 1, exp: Math.min(60, Math.max(10, Number(exp) || 25)), metric: 'manual', windowLabel: 'Mandiri' });
    setTitle('');
  };

  return (
    <div className="space-y-4">
      <div className="mra-card rounded-3xl p-5 flex items-center gap-3.5" style={{ background: 'var(--hero-bg)' }}>
        <FeatureIconBadge icon={ScrollText} size="lg" />
        <div>
          <h2 className="font-display text-lg font-extrabold mra-text">Quest System</h2>
          <p className="text-xs mra-text-secondary">Misi sehat harian, mingguan, dan rest day tanpa hukuman. Klaim XP saat progres terpenuhi.</p>
        </div>
      </div>

      <form onSubmit={handleAddCustom} className="mra-card rounded-2xl p-4 flex flex-wrap gap-2 items-center">
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Tambah quest kebiasaan pribadi (mis. Peregangan 10 mnt)" className="flex-1 min-w-[200px] mra-input rounded-xl px-3 py-2 text-xs" />
        <input type="number" min={1} max={10} value={target} onChange={(e) => setTarget(e.target.value)} className="w-16 mra-input rounded-xl px-2 py-2 text-xs text-center" aria-label="Target" />
        <input type="number" min={10} max={60} value={exp} onChange={(e) => setExp(e.target.value)} className="w-20 mra-input rounded-xl px-2 py-2 text-xs text-center" aria-label="XP" />
        <button type="submit" className="mra-btn-primary px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1"><Plus className="w-3.5 h-3.5" /> Tambah</button>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {allQuests.map((q) => {
          const val = Math.min(q.target, getMetricValue(q.metric, q.id));
          const pct = Math.round((val / Math.max(1, q.target)) * 100);
          const done = val >= q.target;
          const claimed = Boolean(state.claimedQuests?.[q.id]);
          const isManual = q.metric === 'manual' || q.metric === 'manualOrHealth';
          return (
            <div key={q.id} className="mra-card mra-card-hover rounded-2xl p-4 space-y-3 flex flex-col justify-between" style={{ borderColor: claimed ? 'var(--success)' : done ? 'var(--accent-primary)' : 'var(--border-color)' }}>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="mra-pill text-[9px] font-display font-bold px-2 py-0.5 rounded-full">{q.type}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-mono font-bold" style={{ color: 'var(--accent-primary)' }}>+{q.exp} XP</span>
                    {q.type === 'Custom Quest' && <button onClick={() => onDeleteCustomQuest(q.id)} className="text-rose-400"><Trash2 className="w-3.5 h-3.5" /></button>}
                  </div>
                </div>
                <h4 className="text-xs font-bold mra-text">{q.title}</h4>
                <p className="text-[11px] mra-text-secondary leading-relaxed">{q.desc}</p>
                <div className="w-full h-2 rounded-full overflow-hidden mt-1" style={{ background: 'var(--border-color)' }}>
                  <div className="h-full rounded-full transition-all duration-500" style={{ width: `${pct}%`, background: claimed ? 'var(--success)' : 'var(--button-background)' }} />
                </div>
                <div className="text-[10px] font-mono mra-text-muted">{val} / {q.target} • {q.windowLabel}</div>
              </div>
              <div className="flex gap-2">
                {isManual && !done && !claimed && (
                  <button onClick={() => onCompleteManualQuest(q.id)} className="flex-1 mra-btn-ghost py-2 rounded-xl text-xs font-semibold">Tandai +1 Selesai</button>
                )}
                {claimed ? (
                  <div className="flex-1 py-2 rounded-xl text-xs font-bold text-center inline-flex items-center justify-center gap-1" style={{ background: 'var(--success-soft)', color: 'var(--success)' }}><Check className="w-3.5 h-3.5" /> Sudah Diklaim</div>
                ) : (
                  <button disabled={!done} onClick={() => onClaimQuest(q)} className="flex-1 mra-btn-primary py-2 rounded-xl text-xs font-bold disabled:opacity-40">Klaim Hadiah</button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function DungeonView({ state, progression, onToggleDungeonStep, onCompleteDungeon, theme }) {
  return (
    <div className="space-y-4">
      <div className="mra-card rounded-3xl p-5 flex items-center gap-3.5" style={{ background: 'var(--hero-bg)' }}>
        <FeatureIconBadge icon={Swords} size="lg" />
        <div>
          <h2 className="font-display text-lg font-extrabold mra-text">Fitness Dungeons</h2>
          <p className="text-xs mra-text-secondary">Tantangan tematik aman untuk variasi latihan & koleksi kosmetik. Centang tiap langkah sebelum klaim.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {DUNGEON_DEFINITIONS.map((dg) => {
          const unlocked = progression.level >= dg.minLevel;
          const stepDone = state.dungeonProgress?.[dg.id] || [];
          const allDone = dg.steps.every((_, idx) => stepDone.includes(idx));
          const clears = (state.dungeonHistory || []).filter((h) => h.dungeonId === dg.id).length;
          return (
            <div key={dg.id} className="mra-card rounded-2xl p-4 space-y-3 flex flex-col justify-between">
              <div className="space-y-2.5">
                <DungeonGateArtwork type={dg.artwork} theme={theme} />
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-base font-extrabold mra-text">{dg.title}</h3>
                    <div className="text-[11px] mra-text-muted">{dg.subtitle} • {dg.difficulty} • {dg.estMinutes} mnt</div>
                  </div>
                  <span className="mra-pill text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full">+{dg.exp} XP</span>
                </div>
                <p className="text-xs mra-text-secondary leading-relaxed">{dg.desc}</p>
                {unlocked ? (
                  <div className="space-y-1.5">
                    {dg.steps.map((st, idx) => {
                      const checked = stepDone.includes(idx);
                      return (
                        <button key={idx} onClick={() => onToggleDungeonStep(dg.id, idx)} className="w-full text-left p-2.5 rounded-xl mra-surface-sub flex items-start gap-2.5 text-xs">
                          {checked ? <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--success)' }} /> : <Circle className="w-4 h-4 shrink-0 mt-0.5 mra-text-muted" />}
                          <span className={checked ? 'line-through mra-text-muted' : 'mra-text-secondary'}>{st}</span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="p-3 rounded-xl mra-surface-sub text-xs mra-text-muted flex items-center gap-2"><Lock className="w-4 h-4" /> Terbuka pada Level {dg.minLevel}</div>
                )}
              </div>
              <div className="flex items-center justify-between gap-2 pt-2 border-t mra-border-top">
                <span className="text-[10px] mra-text-muted">Selesai: {clears}×</span>
                <button disabled={!unlocked || !allDone} onClick={() => onCompleteDungeon(dg)} className="mra-btn-primary px-4 py-2 rounded-xl text-xs font-bold disabled:opacity-40">
                  Selesaikan Dungeon
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function AchievementView({ state, theme }) {
  const [filter, setFilter] = useState('All');
  const unlockedCount = Object.keys(state.unlockedAchievements || {}).length;
  const shown = ACHIEVEMENTS_20.filter((a) => {
    const isUn = Boolean(state.unlockedAchievements?.[a.id]);
    if (filter === 'Unlocked') return isUn;
    if (filter === 'Locked') return !isUn;
    return true;
  });

  return (
    <div className="space-y-4">
      <div className="mra-card rounded-3xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3" style={{ background: 'var(--hero-bg)' }}>
        <div className="flex items-center gap-3.5">
          <FeatureIconBadge icon={Trophy} color="var(--warning)" size="lg" />
          <div>
            <h2 className="font-display text-lg font-extrabold mra-text">Achievement Vault ({unlockedCount}/20)</h2>
            <p className="text-xs mra-text-secondary">Koleksi lencana pencapaian sejati berbasis progres & konsistensi.</p>
          </div>
        </div>
        <div className="flex gap-1.5">
          {['All', 'Unlocked', 'Locked'].map((f) => (
            <button key={f} onClick={() => setFilter(f)} className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold ${filter === f ? 'mra-btn-primary' : 'mra-btn-ghost'}`}>{f === 'All' ? 'Semua' : f === 'Unlocked' ? 'Terbuka' : 'Terkunci'}</button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {shown.map((ach) => {
          const isUn = Boolean(state.unlockedAchievements?.[ach.id]);
          const [cur, tgt] = ach.progress(state);
          const pct = Math.min(100, Math.round((cur / Math.max(1, tgt)) * 100));
          const rs = getRarityStyle(ach.tier, theme.isLight, theme);
          return (
            <div key={ach.id} className="mra-card mra-card-hover rounded-2xl p-4 flex flex-col items-center text-center gap-2.5" style={{ borderColor: isUn ? rs.border : 'var(--border-color)', opacity: isUn ? 1 : 0.8 }}>
              <AchievementArtwork motif={ach.motif} tier={ach.tier} unlocked={isUn} size={74} theme={theme} />
              <span className="text-[9px] font-display font-bold px-2.5 py-0.5 rounded-full uppercase" style={{ background: rs.bg, color: rs.color, border: `1px solid ${rs.border}` }}>{ach.tier}</span>
              <h4 className="font-display text-xs font-bold mra-text">{ach.name}</h4>
              <p className="text-[10px] mra-text-muted leading-relaxed flex-1">{ach.desc}</p>
              <div className="w-full space-y-1">
                <div className="w-full h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--border-color)' }}>
                  <div className="h-full rounded-full" style={{ width: `${pct}%`, background: rs.color }} />
                </div>
                <div className="flex justify-between text-[9px] font-mono mra-text-muted">
                  <span>{Math.min(cur, tgt)}/{tgt}</span>
                  <span>+{ach.xp} XP</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function InventoryView({ state, onEquipItem }) {
  const owned = new Set(state.ownedItems || []);
  return (
    <div className="space-y-4">
      <div className="mra-card rounded-3xl p-5 flex items-center gap-3.5" style={{ background: 'var(--hero-bg)' }}>
        <FeatureIconBadge icon={Package} size="lg" />
        <div>
          <h2 className="font-display text-lg font-extrabold mra-text">Inventory & Kosmetik</h2>
          <p className="text-xs mra-text-secondary">100% gratis tanpa pembelian! Kumpulkan frame, gelar, dan latar profil dari quest, achievement, & dungeon.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {INVENTORY_DEFINITIONS.map((item) => {
          const isOwned = owned.has(item.id) || item.defaultOwned;
          const isEquipped = (item.type === 'Avatar Frame' && state.equipped.frame === item.id) || (item.type === 'Title' && state.equipped.title === item.id) || (item.type === 'Profile Background' && state.equipped.background === item.id);
          const equippable = item.type === 'Avatar Frame' || item.type === 'Title' || item.type === 'Profile Background';
          return (
            <div key={item.id} className="mra-card rounded-2xl p-4 flex flex-col justify-between gap-3" style={{ borderColor: isEquipped ? 'var(--accent-primary)' : 'var(--border-color)', opacity: isOwned ? 1 : 0.6 }}>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="mra-pill text-[9px] font-bold px-2 py-0.5 rounded-full">{item.type}</span>
                  {!isOwned && <Lock className="w-3.5 h-3.5 mra-text-muted" />}
                </div>
                <h4 className="font-display text-sm font-bold mra-text">{item.name}</h4>
                <p className="text-[11px] mra-text-secondary">{item.desc}</p>
              </div>
              {isOwned && equippable && (
                <button onClick={() => onEquipItem(item)} className={`w-full py-2 rounded-xl text-xs font-bold ${isEquipped ? 'mra-surface-sub mra-text' : 'mra-btn-primary'}`}>
                  {isEquipped ? '✓ Sedang Dipakai' : 'Pasang'}
                </button>
              )}
              {isOwned && !equippable && <div className="text-[10px] font-semibold" style={{ color: 'var(--success)' }}>✓ Dimiliki</div>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ============================================================================
// 15. VIEWS: BODY ANALYTICS, NUTRITION & RECOVERY, STATISTICS, HISTORY
// ============================================================================
function BodyAnalyticsView({ state, onAddMeasurement, onDeleteMeasurement, theme }) {
  const [form, setForm] = useState({ date: localDateISO(), weightKg: '', heightCm: '', age: '', sex: '', waistCm: '', note: '' });
  const latest = state.measurements[0] || null;
  const bmiEval = latest ? evaluateBMI(latest) : null;
  const chartData = useMemo(() => [...state.measurements].reverse().filter((m) => m.weightKg).map((m) => ({ date: m.date, weight: Number(m.weightKg) })), [state.measurements]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.weightKg && !form.waistCm) return;
    onAddMeasurement({ id: `meas-${Date.now()}`, ...form, weightKg: form.weightKg ? Number(form.weightKg) : '', heightCm: form.heightCm ? Number(form.heightCm) : '', age: form.age ? Number(form.age) : '', waistCm: form.waistCm ? Number(form.waistCm) : '' });
    setForm((p) => ({ ...p, weightKg: '', waistCm: '', note: '' }));
  };

  return (
    <div className="space-y-4">
      <div className="mra-card rounded-3xl p-5 flex items-center gap-3.5" style={{ background: 'var(--hero-bg)' }}>
        <FeatureIconBadge icon={Scale} color="var(--accent-secondary)" size="lg" />
        <div>
          <h2 className="font-display text-lg font-extrabold mra-text">Body Analytics & WHO 2007 BMI</h2>
          <p className="text-xs mra-text-secondary">Pelacakan tubuh yang netral & aman remaja. Untuk usia &lt;18 th memakai standar WHO Growth Reference 2007 (IMT/U).</p>
        </div>
      </div>

      {bmiEval && (
        <div className="mra-card rounded-2xl p-5 space-y-2.5" style={{ borderColor: bmiEval.colorToken }}>
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div>
              <span className="text-[10px] font-display uppercase tracking-wider mra-text-muted">{bmiEval.referenceName}</span>
              <h3 className="font-display text-2xl font-extrabold mra-text">{bmiEval.bmi} kg/m²</h3>
            </div>
            <span className="px-3 py-1 rounded-full text-xs font-bold" style={{ background: 'var(--surface-secondary)', color: bmiEval.colorToken }}>{bmiEval.label}</span>
          </div>
          {bmiEval.gaugePct !== null && (
            <div className="relative h-3 rounded-full overflow-hidden" style={{ background: 'linear-gradient(90deg, #F59E0B 0%, #34D399 45%, #8B5CF6 78%, #F59E0B 100%)' }}>
              <div className="absolute top-0 bottom-0 w-2 bg-white rounded-full shadow" style={{ left: `calc(${bmiEval.gaugePct}% - 4px)` }} />
            </div>
          )}
          <p className="text-xs mra-text-secondary leading-relaxed">{bmiEval.bandText}</p>
          <p className="text-[10px] mra-text-muted">{bmiEval.sourceDetail}</p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <form onSubmit={handleSubmit} className="mra-card rounded-2xl p-4 sm:p-5 space-y-3 text-xs">
          <h3 className="text-xs font-display font-bold uppercase tracking-wider mra-text">Tambah Pengukuran Baru</h3>
          <div className="grid grid-cols-2 gap-2.5">
            <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className="mra-input rounded-xl px-3 py-2" />
            <input type="number" step="0.1" value={form.weightKg} onChange={(e) => setForm({ ...form, weightKg: e.target.value })} placeholder="Berat (kg)" className="mra-input rounded-xl px-3 py-2" />
            <input type="number" value={form.heightCm} onChange={(e) => setForm({ ...form, heightCm: e.target.value })} placeholder="Tinggi (cm)" className="mra-input rounded-xl px-3 py-2" />
            <input type="number" step="0.1" value={form.age} onChange={(e) => setForm({ ...form, age: e.target.value })} placeholder="Usia (tahun)" className="mra-input rounded-xl px-3 py-2" />
            <select value={form.sex} onChange={(e) => setForm({ ...form, sex: e.target.value })} className="mra-input rounded-xl px-3 py-2">
              <option value="">Jenis Kelamin (opsional)</option>
              <option value="male">Laki-laki</option>
              <option value="female">Perempuan</option>
            </select>
            <input type="number" step="0.1" value={form.waistCm} onChange={(e) => setForm({ ...form, waistCm: e.target.value })} placeholder="Lingkar Pinggang (cm)" className="mra-input rounded-xl px-3 py-2" />
          </div>
          <input value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="Catatan singkat (opsional)" className="w-full mra-input rounded-xl px-3 py-2" />
          <button type="submit" className="w-full mra-btn-primary py-2.5 rounded-xl text-xs font-bold">Simpan Pengukuran</button>
        </form>

        <div className="mra-card rounded-2xl p-4 sm:p-5 space-y-3">
          <h3 className="text-xs font-display font-bold uppercase tracking-wider mra-text">Tren Berat Tubuh</h3>
          {chartData.length < 2 ? (
            <p className="text-xs mra-text-muted py-12 text-center">Tambahkan minimal 2 catatan berat untuk melihat grafik tren.</p>
          ) : (
            <div className="h-52 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke={theme.tokens['--chart-grid']} />
                  <XAxis dataKey="date" tick={{ fill: theme.tokens['--text-muted'], fontSize: 10 }} />
                  <YAxis domain={['dataMin - 2', 'dataMax + 2']} tick={{ fill: theme.tokens['--text-muted'], fontSize: 10 }} />
                  <Tooltip contentStyle={{ background: theme.tokens['--chart-tooltip-bg'], borderColor: theme.tokens['--border-color'], color: theme.tokens['--chart-tooltip-text'], fontSize: 11 }} />
                  <Line type="monotone" dataKey="weight" stroke={theme.tokens['--chart-primary']} strokeWidth={2.5} dot={{ r: 3.5 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {state.measurements.length > 0 && (
        <div className="mra-card rounded-2xl p-4 space-y-2">
          <h3 className="text-xs font-display font-bold uppercase tracking-wider mra-text">Riwayat Pengukuran</h3>
          {state.measurements.slice(0, 8).map((m) => (
            <div key={m.id} className="p-3 rounded-xl mra-surface-sub flex items-center justify-between gap-2 text-xs">
              <div>
                <div className="font-semibold mra-text">{m.date} • {formatWeightValue(m.weightKg, state.settings.unit, state.settings.maskWeight)} {m.heightCm ? `• ${m.heightCm} cm` : ''}</div>
                {m.note && <div className="text-[10px] mra-text-muted">{m.note}</div>}
              </div>
              <button onClick={() => onDeleteMeasurement(m.id)} className="text-rose-400 p-1.5"><Trash2 className="w-3.5 h-3.5" /></button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function NutritionRecoveryView({ state, streakSnap, onAddWater, onResetWater, onAddHealthLog, onDeleteHealthLog, onToggleRestToday }) {
  const [sleep, setSleep] = useState(8);
  const [energy, setEnergy] = useState('Baik');
  const [soreness, setSoreness] = useState('Ringan');
  const [note, setNote] = useState('');
  const waterCount = state.waterToday?.date === streakSnap.todayISO ? state.waterToday.count : 0;
  const targetWater = state.waterToday?.personalTarget || 6;

  const handleSaveLog = (e) => {
    e.preventDefault();
    onAddHealthLog({ id: `hl-${Date.now()}`, date: streakSnap.todayISO, sleepHours: Number(sleep) || 8, energy, soreness, note: note.trim() });
    setNote('');
  };

  return (
    <div className="space-y-4">
      <div className="mra-card rounded-3xl p-5 flex items-center gap-3.5" style={{ background: 'var(--hero-bg)' }}>
        <FeatureIconBadge icon={Apple} color="var(--success)" size="lg" />
        <div>
          <h2 className="font-display text-lg font-extrabold mra-text">Nutrisi, Hidrasi & Pemulihan</h2>
          <p className="text-xs mra-text-secondary">Pendekatan seimbang & ramah remaja tanpa diet ekstrem. Tidur cukup dan istirahat adalah kunci hasil sehat.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="mra-card rounded-2xl p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-display font-bold uppercase tracking-wider mra-text inline-flex items-center gap-2"><Droplets className="w-4 h-4" style={{ color: 'var(--chart-tertiary)' }} /> Hidrasi Hari Ini</h3>
            <span className="font-mono text-xs font-bold mra-text">{waterCount} / {targetWater} gelas</span>
          </div>
          <div className="w-full h-3 rounded-full overflow-hidden" style={{ background: 'var(--border-color)' }}>
            <div className="h-full rounded-full transition-all duration-500" style={{ width: `${Math.min(100, (waterCount / targetWater) * 100)}%`, background: 'var(--chart-tertiary)' }} />
          </div>
          <div className="flex gap-2">
            <button onClick={onAddWater} className="flex-1 mra-btn-primary py-2.5 rounded-xl text-xs font-bold">+1 Gelas Air</button>
            <button onClick={onResetWater} className="mra-btn-ghost px-3 py-2.5 rounded-xl text-xs">Reset</button>
            <button onClick={onToggleRestToday} className="mra-btn-ghost px-3 py-2.5 rounded-xl text-xs">{streakSnap.isTodayRest ? 'Batal Rest' : 'Rest Day'}</button>
          </div>
        </div>

        <form onSubmit={handleSaveLog} className="mra-card rounded-2xl p-4 sm:p-5 space-y-3 text-xs">
          <h3 className="text-xs font-display font-bold uppercase tracking-wider mra-text">Jurnal Tidur & Pemulihan</h3>
          <div className="grid grid-cols-3 gap-2">
            <div><label className="text-[10px] mra-text-muted">Tidur (jam)</label><input type="number" step="0.5" min="1" max="15" value={sleep} onChange={(e) => setSleep(e.target.value)} className="w-full mra-input rounded-xl px-2.5 py-2 mt-0.5" /></div>
            <div><label className="text-[10px] mra-text-muted">Energi</label><select value={energy} onChange={(e) => setEnergy(e.target.value)} className="w-full mra-input rounded-xl px-2 py-2 mt-0.5"><option>Sangat Baik</option><option>Baik</option><option>Biasa</option><option>Lelah</option></select></div>
            <div><label className="text-[10px] mra-text-muted">Pegal Otot</label><select value={soreness} onChange={(e) => setSoreness(e.target.value)} className="w-full mra-input rounded-xl px-2 py-2 mt-0.5"><option>Tidak Ada</option><option>Ringan</option><option>Sedang</option><option>Berat</option></select></div>
          </div>
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Catatan peregangan atau perasaan tubuh hari ini..." className="w-full mra-input rounded-xl px-3 py-2" />
          <button type="submit" className="w-full mra-btn-primary py-2 rounded-xl text-xs font-bold">Simpan Jurnal</button>
        </form>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
        {NUTRITION_GUIDE_SECTIONS.map((sec) => {
          const Icon = sec.icon;
          return (
            <div key={sec.id} className="mra-card rounded-2xl p-4 space-y-2.5">
              <div className="flex items-center gap-2.5">
                <FeatureIconBadge icon={Icon} color={sec.colorToken} size="sm" />
                <div>
                  <h4 className="text-xs font-bold mra-text">{sec.id}</h4>
                  <div className="text-[9px] mra-text-muted">{sec.source}</div>
                </div>
              </div>
              <p className="text-[11px] mra-text-secondary leading-relaxed">{sec.summary}</p>
              <ul className="list-disc pl-4 space-y-1 text-[10px] mra-text-muted">
                {sec.points.map((pt, i) => <li key={i}>{pt}</li>)}
              </ul>
            </div>
          );
        })}
      </div>

      {state.healthLogs.length > 0 && (
        <div className="mra-card rounded-2xl p-4 space-y-2">
          <h3 className="text-xs font-display font-bold uppercase tracking-wider mra-text">Catatan Pemulihan</h3>
          {state.healthLogs.slice(0, 6).map((hl) => (
            <div key={hl.id} className="p-3 rounded-xl mra-surface-sub flex items-center justify-between text-xs">
              <div>
                <div className="font-semibold mra-text">{hl.date} • Tidur {hl.sleepHours}j • Energi {hl.energy} • Pegal {hl.soreness}</div>
                {hl.note && <div className="text-[10px] mra-text-muted">{hl.note}</div>}
              </div>
              <button onClick={() => onDeleteHealthLog(hl.id)} className="text-rose-400 p-1.5"><Trash2 className="w-3.5 h-3.5" /></button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function StatisticsView({ state, streakSnap, onInspectExercise, theme }) {
  const categoryCounts = useMemo(() => {
    const map = {};
    state.workouts.forEach((w) => (w.categories || []).forEach((c) => { map[c] = (map[c] || 0) + 1; }));
    return Object.entries(map).map(([name, value]) => ({ name, value }));
  }, [state.workouts]);

  const weeklyBars = useMemo(() => {
    const arr = [];
    for (let i = 6; i >= 0; i--) {
      const iso = shiftDateISO(streakSnap.todayISO, -i);
      const count = state.workouts.filter((w) => toLocalISOFromStr(w.date, streakSnap.tz) === iso).length;
      const mins = Math.round(state.workouts.filter((w) => toLocalISOFromStr(w.date, streakSnap.tz) === iso).reduce((s, w) => s + (w.durationSec || 0), 0) / 60);
      arr.push({ day: iso.slice(5), count, mins });
    }
    return arr;
  }, [state.workouts, streakSnap]);

  const personalRecords = useMemo(() => {
    const map = {};
    state.workouts.forEach((w) => {
      (w.exercises || []).forEach((ex) => {
        const name = ex.name || 'Workout';
        if (!map[name] || (ex.completedSets || 0) > map[name].sets) {
          map[name] = { name, sets: ex.completedSets || 0, date: toLocalISOFromStr(w.date, streakSnap.tz) };
        }
      });
    });
    return Object.values(map).sort((a, b) => b.sets - a.sets).slice(0, 6);
  }, [state.workouts, streakSnap.tz]);

  const totalMinutes = Math.round(state.workouts.reduce((s, w) => s + (w.durationSec || 0), 0) / 60);
  const COLORS = [theme.tokens['--chart-primary'], theme.tokens['--chart-secondary'], theme.tokens['--chart-tertiary'], theme.tokens['--chart-quaternary'], theme.tokens['--chart-fifth']];

  return (
    <div className="space-y-4">
      <div className="mra-card rounded-3xl p-5 flex items-center gap-3.5" style={{ background: 'var(--hero-bg)' }}>
        <FeatureIconBadge icon={BarChart3} size="lg" />
        <div>
          <h2 className="font-display text-lg font-extrabold mra-text">Statistik, Weekly Report & PR</h2>
          <p className="text-xs mra-text-secondary">Data murni dari latihan nyata yang sudah selesai dan tersimpan lokal.</p>
        </div>
      </div>

      {state.workouts.length === 0 ? (
        <EmptyStateCard variant="empty_stats" title="Belum Ada Statistik Latihan" description="Selesaikan sesi latihan pertamamu untuk membuka grafik mingguan, distribusi kategori otot, dan Personal Records." theme={theme} />
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="mra-card rounded-2xl p-4"><div className="text-[10px] uppercase mra-text-muted">Total Sesi</div><div className="font-display text-2xl font-extrabold mra-text mt-1">{state.workouts.length}</div></div>
            <div className="mra-card rounded-2xl p-4"><div className="text-[10px] uppercase mra-text-muted">Total Durasi</div><div className="font-display text-2xl font-extrabold mra-text mt-1">{totalMinutes} mnt</div></div>
            <div className="mra-card rounded-2xl p-4"><div className="text-[10px] uppercase mra-text-muted">Best Streak</div><div className="font-display text-2xl font-extrabold mra-text mt-1">{streakSnap.bestStreak}</div></div>
            <div className="mra-card rounded-2xl p-4"><div className="text-[10px] uppercase mra-text-muted">Total XP</div><div className="font-display text-2xl font-extrabold mra-text mt-1">{state.totalExp}</div></div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="mra-card rounded-2xl p-4 sm:p-5 space-y-3">
              <h3 className="text-xs font-display font-bold uppercase tracking-wider mra-text">Menit Latihan (7 Hari Terakhir)</h3>
              <div className="h-56 w-full min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={weeklyBars}>
                    <CartesianGrid strokeDasharray="3 3" stroke={theme.tokens['--chart-grid']} />
                    <XAxis dataKey="day" tick={{ fill: theme.tokens['--text-muted'], fontSize: 10 }} />
                    <YAxis tick={{ fill: theme.tokens['--text-muted'], fontSize: 10 }} />
                    <Tooltip contentStyle={{ background: theme.tokens['--chart-tooltip-bg'], borderColor: theme.tokens['--border-color'], color: theme.tokens['--chart-tooltip-text'], fontSize: 11 }} />
                    <Bar dataKey="mins" fill={theme.tokens['--chart-primary']} radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="mra-card rounded-2xl p-4 sm:p-5 space-y-3">
              <h3 className="text-xs font-display font-bold uppercase tracking-wider mra-text">Distribusi Kategori Otot</h3>
              <div className="h-56 w-full min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={categoryCounts} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={48} outerRadius={80} paddingAngle={3}>
                      {categoryCounts.map((_, idx) => <Cell key={idx} fill={COLORS[idx % COLORS.length]} />)}
                    </Pie>
                    <Tooltip contentStyle={{ background: theme.tokens['--chart-tooltip-bg'], borderColor: theme.tokens['--border-color'], color: theme.tokens['--chart-tooltip-text'], fontSize: 11 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="mra-card rounded-2xl p-4 sm:p-5 space-y-2.5">
              <h3 className="text-xs font-display font-bold uppercase tracking-wider mra-text">Personal Records (Klik untuk Detail)</h3>
              {personalRecords.map((pr) => {
                const exMatch = findExerciseByName(pr.name);
                return (
                  <button
                    key={pr.name}
                    type="button"
                    onClick={() => exMatch && onInspectExercise(exMatch)}
                    className="w-full text-left p-3 rounded-xl mra-surface-sub hover:border-[var(--accent-primary)] transition-all flex items-center justify-between text-xs"
                  >
                    <div><div className="font-semibold mra-text">{pr.name}</div><div className="text-[10px] mra-text-muted">{pr.date}</div></div>
                    <span className="font-mono font-bold" style={{ color: 'var(--warning)' }}>{pr.sets} set</span>
                  </button>
                );
              })}
            </div>

            <div className="mra-card rounded-2xl p-4 sm:p-5 space-y-2.5">
              <h3 className="text-xs font-display font-bold uppercase tracking-wider mra-text">Riwayat XP Terbaru</h3>
              <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                {(state.xpTransactions || []).slice(0, 12).map((tx) => (
                  <div key={tx.id} className="p-2.5 rounded-xl mra-surface-sub flex items-center justify-between text-xs">
                    <span className="mra-text-secondary truncate">{tx.label}</span>
                    <span className="font-mono font-bold shrink-0" style={{ color: 'var(--accent-primary)' }}>+{tx.amount} XP</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function HistoryView({ state, streakSnap, onDeleteWorkout, onExportJSON, onExportCSV, onImportJSON }) {
  const fileRef = useRef(null);
  return (
    <div className="space-y-4">
      <div className="mra-card rounded-3xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3" style={{ background: 'var(--hero-bg)' }}>
        <div className="flex items-center gap-3.5">
          <FeatureIconBadge icon={History} size="lg" />
          <div>
            <h2 className="font-display text-lg font-extrabold mra-text">Riwayat & Backup Data</h2>
            <p className="text-xs mra-text-secondary">Ekspor JSON/CSV atau pulihkan backup lokal Anda kapan saja.</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={onExportJSON} className="mra-btn-primary px-3 py-2 rounded-xl text-[11px] font-bold inline-flex items-center gap-1"><FileJson className="w-3.5 h-3.5" /> Export JSON</button>
          <button onClick={onExportCSV} className="mra-btn-ghost px-3 py-2 rounded-xl text-[11px] font-medium inline-flex items-center gap-1"><FileSpreadsheet className="w-3.5 h-3.5" /> Export CSV</button>
          <button onClick={() => fileRef.current?.click()} className="mra-btn-ghost px-3 py-2 rounded-xl text-[11px] font-medium inline-flex items-center gap-1"><Upload className="w-3.5 h-3.5" /> Restore JSON</button>
          <input ref={fileRef} type="file" accept="application/json" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) onImportJSON(f); e.target.value = ''; }} />
        </div>
      </div>

      {state.workouts.length === 0 ? (
        <div className="mra-card rounded-2xl p-8 text-center text-xs mra-text-muted">Belum ada riwayat sesi latihan.</div>
      ) : (
        <div className="space-y-2.5">
          {state.workouts.map((w) => (
            <div key={w.id} className="mra-card rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="space-y-0.5 min-w-0">
                <div className="text-xs font-bold mra-text truncate">{w.title}</div>
                <div className="text-[10px] mra-text-muted">
                  {toLocalISOFromStr(w.date, streakSnap.tz)} • {Math.round((w.durationSec || 0) / 60)} menit • {w.completedSets || 0} set • Kategori: {(w.categories || []).join(', ') || 'Umum'}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="mra-pill text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full">+{w.expGained || 0} XP</span>
                <button onClick={() => onDeleteWorkout(w.id)} className="p-2 rounded-lg mra-surface-sub text-rose-400" aria-label="Hapus sesi"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 16. MRA AI (SMART LOCAL + EXERCISE LOOKUP BUTTONS!), AMBIENCE, PROFILE, SETTINGS
// ============================================================================
function MraAiView({ state, streakSnap, onAddAiMsg, onClearAi, onInspectExercise }) {
  const [input, setInput] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [loading, setLoading] = useState(false);

  const buildLocalReply = (prompt) => {
    const q = prompt.toLowerCase();
    // Cek apakah pengguna menanyakan gerakan spesifik dari 160 latihan
    const matchedEx = FULL_EXERCISE_LIBRARY.find((ex) => q.includes(ex.name.toLowerCase()) || (ex.name.toLowerCase() === 'push-up' && q.includes('push up')));
    if (matchedEx) {
      return {
        text: `**${matchedEx.name}** (${matchedEx.categoryLabel} • ${matchedEx.difficulty})\n\n${matchedEx.whatIsIt}\n\n• **Otot Utama:** ${matchedEx.targetMuscle}\n• **Tempo:** ${matchedEx.tempo}\n• **Cek Postur:** ${matchedEx.formCheck}\n• **Saran Set:** ${matchedEx.prescription}`,
        exerciseName: matchedEx.name,
      };
    }
    if (q.includes('streak') || q.includes('konsisten')) {
      return { text: `Saat ini streak kamu **${streakSnap.currentStreak} ${streakSnap.mode === 'weekly' ? 'minggu' : 'hari'}** (Rekor terbaik: ${streakSnap.bestStreak}). Gunakan fitur **Rest Day** saat butuh pemulihan agar streak harian tetap aman tanpa memaksakan tubuh!` };
    }
    if (q.includes('makan') || q.includes('nutrisi') || q.includes('diet') || q.includes('protein')) {
      return { text: `Untuk pola makan sehat & aman: ikuti panduan **Isi Piringku** (protein seperti telur/ayam/tahu/tempe, karbohidrat energi cukup, lemak sehat, serta sayur & buah). Hindari diet ketat ekstrem agar pertumbuhan dan energi tetap optimal.` };
    }
    if (q.includes('pemula') || q.includes('mulai') || q.includes('rumah')) {
      return { text: `Rekomendasi sesi pemula di rumah (20–25 menit):\n• **Incline Push-Up / Push-Up** (3×8–12)\n• **Bodyweight Squat** (3×12)\n• **Glute Bridge** (3×12)\n• **Forearm Plank** (3×30 detik)\n• **Cat-Cow Stretch** (2×10)\nUtamakan teknik rapi dan istirahat 60 detik antar set.` };
    }
    return { text: `Halo **${state.profile.name}**! Kamu sudah menyelesaikan **${state.workouts.length} sesi** (Total ${state.totalExp} XP). Coba tanyakan nama gerakan spesifik seperti *"Apa itu Push-Up?"*, *"Jelaskan Bodyweight Squat"*, tips *pemulihan*, *streak*, atau *menu makan seimbang*.` };
  };

  const handleSend = async (e) => {
    e.preventDefault();
    const msg = input.trim();
    if (!msg || loading) return;
    setInput('');
    onAddAiMsg({ id: `u-${Date.now()}`, role: 'user', text: msg });
    setLoading(true);
    try {
      if (apiKey.trim()) {
        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey.trim())}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contents: [{ parts: [{ text: `Kamu adalah asisten kebugaran MRA AI di aplikasi MRA GYM v${APP_VERSION}. Jawab ramah dalam bahasa Indonesia, aman untuk remaja <18 tahun, tanpa diet ekstrem atau saran medis berbahaya. Pertanyaan: ${msg}` }] }] }),
        });
        const data = await res.json();
        const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (reply) { onAddAiMsg({ id: `a-${Date.now()}`, role: 'assistant', text: reply }); setLoading(false); return; }
      }
    } catch { /* fallback to local engine */ }
    const loc = buildLocalReply(msg);
    onAddAiMsg({ id: `a-${Date.now()}`, role: 'assistant', text: loc.text, exerciseName: loc.exerciseName });
    setLoading(false);
  };

  return (
    <div className="space-y-4 flex flex-col">
      <div className="mra-card rounded-3xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3" style={{ background: 'var(--hero-bg)' }}>
        <div className="flex items-center gap-3.5">
          <FeatureIconBadge icon={Bot} size="lg" />
          <div>
            <h2 className="font-display text-lg font-extrabold mra-text">MRA AI Assistant</h2>
            <p className="text-xs mra-text-secondary">Berjalan offline dengan engine pintar lokal (atau opsional API Key Gemini pribadi).</p>
          </div>
        </div>
        <button onClick={onClearAi} className="mra-btn-ghost px-3 py-2 rounded-xl text-xs">Bersihkan Chat</button>
      </div>

      <div className="mra-card rounded-2xl p-4 space-y-2">
        <label className="text-[10px] uppercase tracking-wider mra-text-muted">API Key Gemini Opsional (tidak disimpan permanen)</label>
        <input type="password" value={apiKey} onChange={(e) => setApiKey(e.target.value)} placeholder="Kosongkan untuk memakai MRA AI Lokal (Gratis & Cepat)" className="w-full mra-input rounded-xl px-3 py-2 text-xs" />
      </div>

      <div className="mra-card rounded-2xl p-4 space-y-3 min-h-[260px] max-h-[420px] overflow-y-auto">
        {(state.aiHistory || []).length === 0 ? (
          <div className="text-center py-8 space-y-3">
            <p className="text-xs mra-text-muted">Tanya apa saja seputar latihan, gizi sehat, atau nama gerakan!</p>
            <div className="flex flex-wrap gap-2 justify-center">
              {['Apa itu Push-Up?', 'Latihan pemula di rumah', 'Tips menjaga streak', 'Panduan makan seimbang'].map((chip) => (
                <button key={chip} onClick={() => setInput(chip)} className="px-3 py-1.5 rounded-full mra-btn-ghost text-[11px]">{chip}</button>
              ))}
            </div>
          </div>
        ) : (
          state.aiHistory.map((m) => {
            const linkedEx = m.exerciseName ? findExerciseByName(m.exerciseName) : null;
            return (
              <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className="max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed space-y-2" style={{ background: m.role === 'user' ? 'var(--accent-soft)' : 'var(--surface-secondary)', border: `1px solid ${m.role === 'user' ? 'var(--accent-border)' : 'var(--border-color)'}` }}>
                  <div>{renderFormattedText(m.text)}</div>
                  {linkedEx && (
                    <button onClick={() => onInspectExercise(linkedEx)} className="mra-btn-primary px-3 py-1.5 rounded-lg text-[10px] font-bold inline-flex items-center gap-1">
                      <Info className="w-3 h-3" /> Buka Panduan {linkedEx.name}
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
        {loading && <div className="text-xs mra-text-muted">MRA AI sedang berpikir...</div>}
      </div>

      <form onSubmit={handleSend} className="flex gap-2">
        <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Contoh: Apa itu Push-Up dan manfaatnya?" className="flex-1 mra-input rounded-xl px-4 py-2.5 text-xs" />
        <button type="submit" className="mra-btn-primary px-4 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5"><Send className="w-4 h-4" /> Kirim</button>
      </form>
    </div>
  );
}

function MraAmbienceView({ soundEnabled }) {
  const [playingId, setPlayingId] = useState('');
  const [volume, setVolume] = useState(0.28);
  const ctxRef = useRef(null);
  const gainRef = useRef(null);

  const stopSound = useCallback(() => {
    try { ctxRef.current?.close(); } catch { /* ignore */ }
    ctxRef.current = null; gainRef.current = null; setPlayingId('');
  }, []);

  useEffect(() => () => stopSound(), [stopSound]);
  useEffect(() => { if (gainRef.current) gainRef.current.gain.value = volume * 0.2; }, [volume]);

  const startPreset = (preset) => {
    if (playingId === preset.id) { stopSound(); return; }
    stopSound();
    if (!soundEnabled) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioCtx();
      const gain = ctx.createGain();
      gain.gain.value = volume * 0.2;
      gain.connect(ctx.destination);
      if (preset.type === 'noise') {
        const bufferSize = ctx.sampleRate * 2;
        const buf = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buf.getChannelData(0);
        let last = 0;
        for (let i = 0; i < bufferSize; i++) {
          const white = Math.random() * 2 - 1;
          data[i] = (last + 0.02 * white) / 1.02;
          last = data[i];
          data[i] *= 2.4;
        }
        const noise = ctx.createBufferSource();
        noise.buffer = buf; noise.loop = true;
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass'; filter.frequency.value = preset.freq;
        noise.connect(filter); filter.connect(gain); noise.start();
      } else {
        const osc = ctx.createOscillator();
        osc.type = 'sine'; osc.frequency.value = preset.freq;
        osc.connect(gain); osc.start();
      }
      ctxRef.current = ctx; gainRef.current = gain; setPlayingId(preset.id);
    } catch { /* ignore */ }
  };

  const presets = [
    { id: 'rain', title: 'Soft Rain', desc: 'Suara hujan lembut untuk fokus & relaksasi.', type: 'noise', freq: 900, icon: CloudRain, color: '#38BDF8' },
    { id: 'waves', title: 'Ocean Calm', desc: 'Deru ombak pelan cocok untuk peregangan.', type: 'noise', freq: 420, icon: Waves, color: '#2DD4BF' },
    { id: 'pulse', title: 'Focus Drone', desc: 'Frekuensi rendah tenang saat latihan core.', type: 'tone', freq: 110, icon: Radio, color: '#A855F7' },
    { id: 'rest', title: 'Recovery Tone', desc: 'Nada lembut untuk pendinginan & tidur.', type: 'tone', freq: 174, icon: Moon, color: '#34D399' },
  ];

  return (
    <div className="space-y-4">
      <div className="mra-card rounded-3xl p-5 flex items-center gap-3.5" style={{ background: 'var(--hero-bg)' }}>
        <FeatureIconBadge icon={Music} color="var(--accent-secondary)" size="lg" />
        <div>
          <h2 className="font-display text-lg font-extrabold mra-text">MRA Ambience</h2>
          <p className="text-xs mra-text-secondary">Audio fokus & relaksasi murni dari Web Audio API (tanpa kuota & berjalan offline).</p>
        </div>
      </div>
      <div className="mra-card rounded-2xl p-4 flex items-center gap-3">
        <Volume2 className="w-4 h-4 mra-text-muted shrink-0" />
        <input type="range" min={0} max={1} step={0.05} value={volume} onChange={(e) => setVolume(Number(e.target.value))} className="flex-1 accent-sky-500" />
        <span className="text-xs font-mono mra-text-muted w-10 text-right">{Math.round(volume * 100)}%</span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {presets.map((p) => {
          const Icon = p.icon;
          const active = playingId === p.id;
          return (
            <button key={p.id} onClick={() => startPreset(p)} className="mra-card mra-card-hover rounded-2xl p-4 text-left flex items-center justify-between gap-3" style={{ borderColor: active ? p.color : 'var(--border-color)' }}>
              <div className="flex items-center gap-3">
                <FeatureIconBadge icon={Icon} color={p.color} />
                <div>
                  <div className="text-xs font-bold mra-text">{p.title}</div>
                  <div className="text-[10px] mra-text-muted">{p.desc}</div>
                </div>
              </div>
              <div className="w-9 h-9 rounded-full flex items-center justify-center shrink-0" style={{ background: active ? p.color : 'var(--surface-secondary)', color: active ? '#020B14' : 'var(--text-primary)' }}>
                {active ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function ProfileView({ state, progression, rank, onUpdateProfile, onOpenWhatsNew }) {
  const [name, setName] = useState(state.profile.name);
  const [bio, setBio] = useState(state.profile.bio || '');
  const avatarRef = useRef(null);
  const handleAvatarUpload = (file) => {
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => onUpdateProfile({ avatarDataUrl: String(reader.result || ''), avatarType: 'photo' });
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-4">
      <div className="mra-card rounded-3xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4" style={{ background: 'var(--hero-bg)' }}>
        <div className="flex items-center gap-4">
          <div onClick={() => avatarRef.current?.click()} className="w-16 h-16 rounded-2xl overflow-hidden mra-border flex items-center justify-center cursor-pointer shrink-0" style={{ background: 'var(--surface-secondary)' }}>
            {state.profile.avatarDataUrl ? <img src={state.profile.avatarDataUrl} alt="Avatar" className="w-full h-full object-cover" /> : <RankEmblem rankId={rank.id} size={52} />}
          </div>
          <input ref={avatarRef} type="file" accept="image/*" className="hidden" onChange={(e) => { handleAvatarUpload(e.target.files?.[0]); e.target.value = ''; }} />
          <div>
            <h2 className="font-display text-lg font-extrabold mra-text">{state.profile.name}</h2>
            <p className="text-xs mra-text-muted">{state.profile.email} • Level {progression.level} ({rank.name})</p>
          </div>
        </div>
        <button onClick={onOpenWhatsNew} className="mra-btn-ghost px-3.5 py-2 rounded-xl text-xs font-medium inline-flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5" style={{ color: 'var(--accent-primary)' }} /> Catatan Versi v{APP_VERSION}
        </button>
      </div>

      <div className="mra-card rounded-2xl p-5 space-y-3 text-xs">
        <h3 className="text-xs font-display font-bold uppercase tracking-wider mra-text">Edit Profil Lokal</h3>
        <div className="space-y-1">
          <label className="text-[10px] mra-text-muted">Nama Tampilan</label>
          <input value={name} onChange={(e) => setName(e.target.value)} className="w-full mra-input rounded-xl px-3 py-2" />
        </div>
        <div className="space-y-1">
          <label className="text-[10px] mra-text-muted">Bio Singkat</label>
          <input value={bio} onChange={(e) => setBio(e.target.value)} className="w-full mra-input rounded-xl px-3 py-2" />
        </div>
        <button onClick={() => onUpdateProfile({ name: name.trim() || 'Athlete', bio })} className="mra-btn-primary px-5 py-2.5 rounded-xl text-xs font-bold">Simpan Profil</button>
      </div>
    </div>
  );
}

function SettingsView({ state, onUpdateSettings, onResetData, onLogout, onOpenWhatsNew }) {
  const s = state.settings;
  return (
    <div className="space-y-4">
      <div className="mra-card rounded-3xl p-5 flex items-center gap-3.5" style={{ background: 'var(--hero-bg)' }}>
        <FeatureIconBadge icon={Settings} size="lg" />
        <div>
          <h2 className="font-display text-lg font-extrabold mra-text">Pengaturan Sistem v{APP_VERSION}</h2>
          <p className="text-xs mra-text-secondary">Kustomisasi tema warna, intensitas animasi, ukuran teks, aksesibilitas, dan privasi.</p>
        </div>
      </div>

      <div className="mra-card rounded-2xl p-5 space-y-3">
        <h3 className="text-xs font-display font-bold uppercase tracking-wider mra-text">Pilih Tema Global (6 Preset Premium)</h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {Object.values(THEME_PRESETS).map((preset) => {
            const active = s.themePreset === preset.id;
            return (
              <button key={preset.id} onClick={() => onUpdateSettings({ themePreset: preset.id, accentOverride: '' })} className="p-3 rounded-2xl text-left transition-all border" style={{ background: active ? 'var(--accent-soft)' : 'var(--surface-secondary)', borderColor: active ? 'var(--accent-primary)' : 'var(--border-color)' }}>
                <div className="flex gap-1 mb-2">
                  {preset.previewSwatches.map((hex, i) => <span key={i} className="w-4 h-4 rounded-full border border-white/20" style={{ background: hex }} />)}
                </div>
                <div className="text-xs font-bold mra-text">{preset.name}</div>
                <div className="text-[9px] mra-text-muted mt-0.5 line-clamp-1">{preset.desc}</div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="mra-card rounded-2xl p-5 space-y-3">
          <h3 className="text-xs font-display font-bold uppercase tracking-wider mra-text">Animasi & Aksesibilitas</h3>
          <div className="grid grid-cols-4 gap-1.5">
            {['off', 'low', 'medium', 'high'].map((lvl) => (
              <button key={lvl} onClick={() => onUpdateSettings({ animationIntensity: lvl, enableAnimations: lvl !== 'off' })} className={`py-2 rounded-xl text-[10px] font-bold uppercase ${s.animationIntensity === lvl ? 'mra-btn-primary' : 'mra-btn-ghost'}`}>{lvl}</button>
            ))}
          </div>
          <ToggleSwitch checked={s.reducedMotion} onChange={(v) => onUpdateSettings({ reducedMotion: v })} label="Reduced Motion" sub="Mengurangi efek gerak bagi kenyamanan mata." />
          <ToggleSwitch checked={s.highContrast} onChange={(v) => onUpdateSettings({ highContrast: v })} label="High Contrast" sub="Mempertegas batas kartu & keterbacaan teks." />
          <ToggleSwitch checked={s.soundEnabled} onChange={(v) => onUpdateSettings({ soundEnabled: v })} label="Efek Suara & Audio" sub="Suara timer selesai, chime, & MRA Ambience." />
          <ToggleSwitch checked={s.maskWeight} onChange={(v) => onUpdateSettings({ maskWeight: v })} label="Samarkan Berat Badan" sub="Sembunyikan angka berat di ringkasan demi privasi." />
          <div className="flex gap-2 pt-1">
            {['normal', 'large'].map((ts) => (
              <button key={ts} onClick={() => onUpdateSettings({ textSize: ts })} className={`flex-1 py-2 rounded-xl text-xs font-semibold ${s.textSize === ts ? 'mra-btn-primary' : 'mra-btn-ghost'}`}>
                Teks: {ts === 'normal' ? 'Normal' : 'Besar'}
              </button>
            ))}
          </div>
        </div>

        <div className="mra-card rounded-2xl p-5 space-y-3">
          <h3 className="text-xs font-display font-bold uppercase tracking-wider mra-text">Kartu Dashboard & Akun</h3>
          <div className="grid grid-cols-2 gap-2">
            {[
              ['streak', 'Fire Streak'],
              ['progressRings', 'Progress Rings'],
              ['quickWorkouts', 'WO Populer'],
              ['attributes', 'Atribut Atlet'],
              ['aiQuick', 'MRA AI Cepat'],
              ['recentActivity', 'Aktivitas'],
            ].map(([k, lbl]) => (
              <button key={k} onClick={() => onUpdateSettings({ dashboardCards: { ...(s.dashboardCards || {}), [k]: !(s.dashboardCards?.[k] !== false) } })} className={`py-2 px-2.5 rounded-xl text-[10px] font-semibold text-left ${s.dashboardCards?.[k] !== false ? 'mra-pill' : 'mra-btn-ghost'}`}>
                {s.dashboardCards?.[k] !== false ? '✓ ' : '+ '}{lbl}
              </button>
            ))}
          </div>
          <div className="pt-3 border-t mra-border-top flex flex-wrap gap-2">
            <button onClick={onOpenWhatsNew} className="mra-btn-ghost px-3 py-2 rounded-xl text-xs">What&apos;s New v{APP_VERSION}</button>
            <button onClick={onLogout} className="mra-btn-ghost px-3 py-2 rounded-xl text-xs inline-flex items-center gap-1"><LogOut className="w-3.5 h-3.5" /> Keluar</button>
            <button onClick={onResetData} className="px-3 py-2 rounded-xl text-xs font-semibold border" style={{ background: 'var(--danger-soft)', borderColor: 'var(--danger)', color: 'var(--danger)' }}>Reset Semua Data</button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 17. ACTIVE WORKOUT SESSION VIEW (WITH BUG-FREE LIVE "DETAIL GERAKAN" BUTTON!)
// ============================================================================
function ActiveSessionView({ session, onUpdateSession, onFinish, onCancel, onInspectExercise, soundEnabled, hapticsEnabled, theme, reducedMotion }) {
  const [elapsed, setElapsed] = useState(0);
  const [restLeft, setRestLeft] = useState(0);
  const [restActive, setRestActive] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const restDoneRef = useRef(false);

  useEffect(() => {
    const id = setInterval(() => setElapsed(Math.floor((Date.now() - session.startedAt) / 1000)), 1000);
    return () => clearInterval(id);
  }, [session.startedAt]);

  useEffect(() => {
    if (!restActive) return undefined;
    restDoneRef.current = false;
    const id = setInterval(() => {
      setRestLeft((prev) => {
        if (prev <= 1) {
          if (!restDoneRef.current) {
            restDoneRef.current = true;
            playUiTone('timer', soundEnabled);
            triggerHaptic(35, hapticsEnabled);
          }
          setRestActive(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [restActive, soundEnabled, hapticsEnabled]);

  const currentEx = session.exercises[session.currentIndex];
  const currentSets = session.setsMap[currentEx.id] || [];
  const totalSetsDone = Object.values(session.setsMap).flat().filter((s) => s.done).length;
  const totalSetsAll = Object.values(session.setsMap).flat().length;
  const fmt = (sec) => `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;

  const toggleSet = (setIdx) => {
    const nextMap = { ...session.setsMap };
    const arr = [...(nextMap[currentEx.id] || [])];
    const nextDone = !arr[setIdx]?.done;
    arr[setIdx] = { ...arr[setIdx], done: nextDone };
    nextMap[currentEx.id] = arr;
    onUpdateSession({ ...session, setsMap: nextMap });
    if (nextDone) {
      playUiTone('chime', soundEnabled);
      triggerHaptic(18, hapticsEnabled);
      if (currentEx.restSec > 0) { setRestLeft(currentEx.restSec); setRestActive(true); }
    }
  };

  return (
    <div className={`${fullscreen ? 'fixed inset-0 z-[70] p-4 sm:p-6 overflow-y-auto' : 'max-w-3xl mx-auto'}`} style={{ background: fullscreen ? 'var(--background)' : 'transparent' }}>
      <div className="mra-card rounded-3xl p-4 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div>
            <span className="mra-pill text-[9px] font-display font-bold px-2.5 py-0.5 rounded-full">SESI AKTIF • {session.currentIndex + 1}/{session.exercises.length}</span>
            <h2 className="font-display text-lg font-extrabold mra-text mt-1">{session.title}</h2>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-sm font-bold px-3 py-1.5 rounded-xl mra-surface-sub mra-text">{fmt(elapsed)}</span>
            <button onClick={() => setFullscreen(!fullscreen)} className="p-2 rounded-xl mra-surface-sub mra-text-muted">{fullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}</button>
            <button onClick={onCancel} className="p-2 rounded-xl mra-surface-sub text-rose-400" aria-label="Batalkan sesi"><X className="w-4 h-4" /></button>
          </div>
        </div>

        <div className="w-full h-2 rounded-full overflow-hidden" style={{ background: 'var(--border-color)' }}>
          <div className="h-full rounded-full transition-all duration-500" style={{ width: `${Math.round((totalSetsDone / Math.max(1, totalSetsAll)) * 100)}%`, background: 'var(--button-background)' }} />
        </div>

        <ExerciseIllustration category={currentEx.category} illusType={currentEx.illusType} equipment={currentEx.equipment} theme={theme} phase={2} animated={!reducedMotion} />

        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="font-display text-base sm:text-lg font-bold mra-text">{currentEx.name}</h3>
            <p className="text-[11px] mra-text-secondary leading-relaxed mt-0.5">{currentEx.shortSummary}</p>
            <p className="text-[10px] font-medium mt-1" style={{ color: 'var(--accent-primary)' }}>{currentEx.targetMuscle} • {currentEx.prescription}</p>
          </div>
          <button
            type="button"
            onClick={() => onInspectExercise(currentEx)}
            className="mra-btn-ghost px-3 py-2 rounded-xl text-[11px] font-semibold inline-flex items-center gap-1 shrink-0"
          >
            <BookOpen className="w-3.5 h-3.5" /> Panduan
          </button>
        </div>

        <div className="space-y-2">
          {currentSets.map((st, idx) => (
            <button key={idx} onClick={() => toggleSet(idx)} className="w-full p-3.5 rounded-xl flex items-center justify-between transition-all border" style={{ background: st.done ? 'var(--success-soft)' : 'var(--surface-secondary)', borderColor: st.done ? 'var(--success)' : 'var(--border-color)' }}>
              <span className="text-xs font-semibold mra-text">Set {idx + 1} — {currentEx.prescription.split('×')[1]?.trim() || 'Selesai terkontrol'}</span>
              {st.done ? <CheckCircle2 className="w-5 h-5" style={{ color: 'var(--success)' }} /> : <Circle className="w-5 h-5 mra-text-muted" />}
            </button>
          ))}
        </div>

        {restActive && (
          <div className="p-3.5 rounded-2xl flex items-center justify-between border" style={{ background: 'var(--accent-soft)', borderColor: 'var(--accent-border)' }}>
            <div className="flex items-center gap-2 text-xs font-semibold mra-text"><Timer className="w-4 h-4" style={{ color: 'var(--accent-primary)' }} /> Istirahat: <span className="font-mono text-sm">{restLeft}s</span></div>
            <button onClick={() => { setRestActive(false); setRestLeft(0); }} className="mra-btn-ghost px-3 py-1 rounded-lg text-[10px] font-semibold">Lewati</button>
          </div>
        )}

        <div className="flex items-center justify-between gap-2 pt-2 border-t mra-border-top">
          <button disabled={session.currentIndex === 0} onClick={() => onUpdateSession({ ...session, currentIndex: session.currentIndex - 1 })} className="mra-btn-ghost px-3 py-2.5 rounded-xl text-xs font-semibold disabled:opacity-40 inline-flex items-center gap-1"><SkipBack className="w-3.5 h-3.5" /> Prev</button>
          <button onClick={() => onFinish(elapsed, totalSetsDone)} className="mra-btn-primary px-5 py-2.5 rounded-xl text-xs font-display font-bold inline-flex items-center gap-1.5"><Check className="w-4 h-4" /> Selesaikan ({totalSetsDone} Set)</button>
          <button disabled={session.currentIndex >= session.exercises.length - 1} onClick={() => onUpdateSession({ ...session, currentIndex: session.currentIndex + 1 })} className="mra-btn-ghost px-3 py-2.5 rounded-xl text-xs font-semibold disabled:opacity-40 inline-flex items-center gap-1">Next <SkipForward className="w-3.5 h-3.5" /></button>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 18. GROUPED NAVIGATION CONFIG (RAPI, PROFESIONAL, PREMIUM)
// ============================================================================
const NAV_GROUPS = [
  { group: 'Beranda', items: [{ id: 'dashboard', label: 'Beranda', icon: Home }] },
  {
    group: 'Latihan',
    items: [
      { id: 'workout', label: 'Workout (160)', icon: Dumbbell },
      { id: 'muscle_map', label: 'Muscle Map', icon: Layers },
      { id: 'planner', label: 'Smart Planner', icon: Sparkles },
    ],
  },
  {
    group: 'Progres',
    items: [
      { id: 'streak', label: 'Fire Streak', icon: Flame },
      { id: 'status', label: 'Status & Rank', icon: Shield },
      { id: 'quests', label: 'Quest System', icon: ScrollText },
      { id: 'dungeons', label: 'Dungeon', icon: Swords },
      { id: 'achievements', label: 'Achievement', icon: Trophy },
      { id: 'inventory', label: 'Inventory', icon: Package },
      { id: 'stats', label: 'Statistik & PR', icon: BarChart3 },
      { id: 'history', label: 'Riwayat & Backup', icon: History },
    ],
  },
  {
    group: 'Kesehatan',
    items: [
      { id: 'body', label: 'Body Analytics', icon: Scale },
      { id: 'nutrition', label: 'Nutrisi & Pulih', icon: Apple },
    ],
  },
  {
    group: 'Asisten',
    items: [
      { id: 'ai', label: 'MRA AI', icon: Bot },
      { id: 'ambience', label: 'MRA Ambience', icon: Music },
    ],
  },
  {
    group: 'Sistem',
    items: [
      { id: 'profile', label: 'Profil', icon: User },
      { id: 'settings', label: 'Pengaturan', icon: Settings },
    ],
  },
];
const ALL_NAV_ITEMS = NAV_GROUPS.flatMap((g) => g.items);

// ============================================================================
// 19. GLOBAL STYLES (COMPLETE, PREMIUM, LIGHT/DARK SAFE, MOTION-AWARE)
// ============================================================================
function GlobalStyles({ theme, motionIntensity, highContrast, textSize }) {
  const tokensCss = Object.entries(theme.tokens).map(([k, v]) => `${k}: ${v};`).join('\n');
  return (
    <style>{`
      @import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@500;700&family=Orbitron:wght@600;700;800;900&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');

      :root {
        ${tokensCss}
        color-scheme: ${theme.isLight ? 'light' : 'dark'};
      }

      * { box-sizing: border-box; }
      html, body {
        margin: 0;
        padding: 0;
        overflow-x: hidden;
        background: var(--background);
        color: var(--text-primary);
        font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
        font-size: ${textSize === 'large' ? '16px' : '15px'};
        -webkit-font-smoothing: antialiased;
      }

      .font-display { font-family: 'Orbitron', 'Plus Jakarta Sans', sans-serif; letter-spacing: 0.02em; }
      .font-mono { font-family: 'JetBrains Mono', ui-monospace, monospace; }

      .mra-root {
        background-color: var(--background);
        background-image:
          radial-gradient(640px circle at 12% 0%, var(--background-glow-1), transparent 55%),
          radial-gradient(560px circle at 92% 18%, var(--background-glow-2), transparent 55%);
        background-attachment: fixed;
        color: var(--text-primary);
      }

      .mra-text { color: var(--text-primary); }
      .mra-text-secondary { color: var(--text-secondary); }
      .mra-text-muted { color: var(--text-muted); }

      .mra-border { border: 1px solid ${highContrast ? 'var(--border-strong)' : 'var(--border-color)'}; }
      .mra-border-top { border-color: ${highContrast ? 'var(--border-strong)' : 'var(--border-color)'}; }
      .mra-border-right { border-color: ${highContrast ? 'var(--border-strong)' : 'var(--border-color)'}; }
      .mra-border-bottom { border-color: ${highContrast ? 'var(--border-strong)' : 'var(--border-color)'}; }

      .mra-card {
        background: var(--card-background);
        border: 1px solid ${highContrast ? 'var(--border-strong)' : 'var(--border-color)'};
        box-shadow: 0 12px 30px -16px var(--shadow-color), inset 0 1px 0 var(--border-specular);
        backdrop-filter: blur(14px);
      }

      .mra-card-hover {
        transition: transform 0.24s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.22s ease, box-shadow 0.24s ease;
      }
      @media (hover: hover) {
        .mra-card-hover:hover {
          transform: translateY(-2px);
          border-color: var(--accent-border);
          box-shadow: 0 16px 36px -14px var(--shadow-color), 0 0 22px -6px var(--glow-shadow), inset 0 1px 0 var(--border-specular);
        }
      }

      .mra-surface-sub {
        background: var(--surface-secondary);
        border: 1px solid ${highContrast ? 'var(--border-strong)' : 'var(--border-color)'};
      }

      .mra-sidebar {
        background: var(--sidebar-background);
        backdrop-filter: blur(18px);
      }

      .mra-header {
        background: var(--header-background);
        backdrop-filter: blur(18px);
      }

      .mra-bottom-nav {
        background: var(--navigation-background);
        backdrop-filter: blur(20px);
        box-shadow: 0 -10px 30px -14px var(--shadow-color);
      }

      .mra-modal {
        background: var(--modal-background);
        box-shadow: 0 26px 64px -18px var(--shadow-color), 0 0 40px -12px var(--glow-shadow), inset 0 1px 0 var(--border-specular);
      }

      .mra-input {
        background: var(--input-background);
        color: var(--input-text);
        border: 1px solid ${highContrast ? 'var(--border-strong)' : 'var(--border-color)'};
        outline: none;
        transition: border-color 0.18s ease, box-shadow 0.18s ease;
      }
      .mra-input:focus {
        border-color: var(--accent-primary);
        box-shadow: 0 0 0 3px var(--accent-soft);
      }

      .mra-btn-primary {
        background: var(--button-background);
        color: var(--button-text);
        border: 1px solid rgba(255,255,255,0.16);
        box-shadow: 0 6px 20px -8px var(--glow-shadow);
        transition: transform 0.16s ease, filter 0.18s ease, box-shadow 0.18s ease;
        cursor: pointer;
      }
      .mra-btn-primary:hover:not(:disabled) {
        filter: brightness(1.08);
        box-shadow: 0 8px 26px -6px var(--glow-shadow);
      }
      .mra-btn-primary:active:not(:disabled) { transform: scale(0.97); }

      .mra-btn-ghost {
        background: var(--surface-secondary);
        color: var(--text-primary);
        border: 1px solid var(--border-color);
        transition: border-color 0.18s ease, background 0.18s ease, transform 0.15s ease;
        cursor: pointer;
      }
      .mra-btn-ghost:hover:not(:disabled) { border-color: var(--accent-border); }
      .mra-btn-ghost:active:not(:disabled) { transform: scale(0.97); }

      .mra-pill {
        background: var(--accent-soft);
        color: var(--accent-primary);
        border: 1px solid var(--accent-border);
      }

      .mra-icon-badge {
        box-shadow: inset 0 1px 0 rgba(255,255,255,0.16);
      }

      .mra-hero-shimmer::after {
        content: '';
        position: absolute;
        inset: 0;
        pointer-events: none;
        background: linear-gradient(120deg, transparent 35%, rgba(255,255,255,0.06) 50%, transparent 65%);
        background-size: 260% 100%;
        animation: ${motionIntensity === 'off' ? 'none' : 'mra-shimmer 7s ease-in-out infinite'};
      }

      @keyframes mra-shimmer {
        0% { background-position: 200% 0; }
        100% { background-position: -100% 0; }
      }
      @keyframes mra-page-enter {
        from { opacity: 0; transform: translate3d(0, 8px, 0); }
        to { opacity: 1; transform: translate3d(0, 0, 0); }
      }
      @keyframes mra-logo-enter {
        0% { opacity: 0; transform: scale(0.84); }
        100% { opacity: 1; transform: scale(1); }
      }
      @keyframes mra-spin-slow {
        from { transform: rotate(0deg); }
        to { transform: rotate(360deg); }
      }
      @keyframes mra-flame-flicker {
        0%, 100% { transform: scale(1) rotate(0deg); }
        30% { transform: scale(1.06, 0.96) rotate(-2.5deg); }
        60% { transform: scale(0.97, 1.07) rotate(2deg); }
      }
      @keyframes mra-ember {
        0% { opacity: 0; transform: translateY(6px) scale(0.6); }
        40% { opacity: 0.95; }
        100% { opacity: 0; transform: translateY(-10px) scale(0.2); }
      }
      @keyframes mra-modal-bg-in { from { opacity: 0; } to { opacity: 1; } }
      @keyframes mra-modal-bg-out { from { opacity: 1; } to { opacity: 0; } }
      @keyframes mra-modal-panel-in { from { opacity: 0; transform: scale(0.95) translateY(8px); } to { opacity: 1; transform: scale(1) translateY(0); } }
      @keyframes mra-modal-panel-out { from { opacity: 1; transform: scale(1); } to { opacity: 0; transform: scale(0.96) translateY(6px); } }

      .mra-page-enter { animation: ${motionIntensity === 'off' ? 'none' : 'mra-page-enter 0.28s cubic-bezier(0.22,1,0.36,1)'}; }
      .mra-logo-enter { animation: ${motionIntensity === 'off' ? 'none' : 'mra-logo-enter 0.5s cubic-bezier(0.22,1,0.36,1)'}; }
      .mra-spin-slow { animation: ${motionIntensity === 'off' ? 'none' : 'mra-spin-slow 18s linear infinite'}; }
      .mra-flame-flicker { transform-origin: 50% 80%; animation: ${motionIntensity === 'off' ? 'none' : 'mra-flame-flicker 1.35s ease-in-out infinite'}; }
      .mra-flame-glow { filter: drop-shadow(0 0 10px rgba(249, 115, 22, 0.55)); }
      .mra-ember { animation: ${motionIntensity === 'off' ? 'none' : 'mra-ember 1.4s ease-out infinite'}; }
      .mra-modal-bg-in { animation: mra-modal-bg-in 0.18s ease forwards; }
      .mra-modal-bg-out { animation: mra-modal-bg-out 0.16s ease forwards; }
      .mra-modal-panel-in { animation: mra-modal-panel-in 0.22s cubic-bezier(0.22,1,0.36,1) forwards; }
      .mra-modal-panel-out { animation: mra-modal-panel-out 0.16s ease forwards; }

      .line-clamp-1 { display: -webkit-box; -webkit-line-clamp: 1; -webkit-box-orient: vertical; overflow: hidden; }
      .line-clamp-2 { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }

      /* v7.0 branded image slots: images are supplied locally by the user, never remote/random. */
      .mra-opening { isolation: isolate; overflow: hidden; background: #060A12 !important; }
      .mra-opening__image { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: center 42%; transform: scale(1.035); animation: mra-opening-zoom 8s ease-out both; }
      .mra-opening__overlay { position: absolute; inset: 0; background: linear-gradient(180deg,rgba(4,8,15,.32) 0%,rgba(4,8,15,.56) 50%,rgba(4,8,15,.88) 100%), radial-gradient(ellipse at center,rgba(3,8,18,.05),rgba(3,8,18,.55)); }
      .mra-opening__content { opacity: .82; transform: translateY(12px); transition: opacity .65s ease, transform .65s cubic-bezier(.22,1,.36,1); }
      .mra-opening__content.is-revealed { opacity: 1; transform: translateY(0); }
      .mra-opening__skip { color: #fff; background: rgba(8,14,25,.5); border: 1px solid rgba(255,255,255,.3); backdrop-filter: blur(12px); }
      .mra-opening__skip:hover { background: rgba(255,255,255,.14); }
      @keyframes mra-opening-zoom { from { transform: scale(1.12); } to { transform: scale(1.035); } }
      .mra-dashboard-hero { min-height: 220px; background: var(--hero-bg); border-color: var(--accent-border); isolation: isolate; }
      .mra-dashboard-hero__image { position: absolute; inset: 0; z-index: 0; width: 100%; height: 100%; object-fit: cover; object-position: center 38%; }
      .mra-dashboard-hero__overlay { position: absolute; inset: 0; z-index: 1; background: linear-gradient(90deg,rgba(4,8,16,.94) 0%,rgba(4,8,16,.76) 48%,rgba(4,8,16,.26) 100%),linear-gradient(0deg,rgba(4,8,16,.4),transparent 65%); pointer-events: none; }
      .mra-dashboard-hero__asset-note { position: absolute; z-index: 2; top: 12px; right: 12px; max-width: min(310px,calc(100% - 24px)); padding: 7px 10px; border: 1px dashed rgba(255,255,255,.4); border-radius: 10px; color: rgba(255,255,255,.82); background: rgba(5,10,18,.54); backdrop-filter: blur(10px); font-size: 9px; line-height: 1.5; }
      .mra-dashboard-hero__asset-note code { color: #fff; overflow-wrap: anywhere; }
      .mra-dashboard-hero .mra-text { color: #fff; }
      .mra-dashboard-hero .mra-text-secondary { color: rgba(255,255,255,.82); }
      .mra-dashboard-hero .mra-text-muted { color: rgba(255,255,255,.68); }
      .mra-root button:focus-visible, .mra-root input:focus-visible, .mra-root select:focus-visible, .mra-root textarea:focus-visible { outline: 2px solid var(--accent-primary); outline-offset: 3px; }
      .mra-btn-primary:disabled, .mra-btn-ghost:disabled { opacity: .45; cursor: not-allowed; box-shadow: none; }
      .mra-dashboard-hero .mra-pill { background: rgba(255,255,255,.12); border-color: rgba(255,255,255,.25); color: #fff; }
      @media (max-width: 640px) {
        .mra-dashboard-hero { min-height: 205px; }
        .mra-dashboard-hero__image { object-position: center 28%; }
        .mra-dashboard-hero__overlay { background: linear-gradient(180deg,rgba(4,8,16,.78) 0%,rgba(4,8,16,.70) 62%,rgba(4,8,16,.48) 100%); }
        .mra-dashboard-hero__asset-note { top: 9px; right: 9px; max-width: 70%; font-size: 8px; }
        .mra-opening__image { object-position: center 35%; }
      }
      @media (prefers-reduced-motion: reduce) {
        .mra-opening__image { animation: none !important; transform: none; }
        .mra-opening__content { transition: none !important; }
        .mra-root *, .mra-root *::before, .mra-root *::after { scroll-behavior: auto !important; animation-duration: .01ms !important; animation-iteration-count: 1 !important; transition-duration: .01ms !important; }
      }

      /* Clean custom scrollbar */
      ::-webkit-scrollbar { width: 6px; height: 6px; }
      ::-webkit-scrollbar-track { background: transparent; }
      ::-webkit-scrollbar-thumb { background: var(--border-color); border-radius: 99px; }
      ::-webkit-scrollbar-thumb:hover { background: var(--accent-border); }
    `}</style>
  );
}

// ============================================================================
// 20. MAIN APP SHELL (COMPLETE & ERROR-FREE!)
// ============================================================================
function MraGymApp() {
  const initialLoad = useMemo(() => loadSavedState(), []);
  const [state, setState] = useState(initialLoad.state);
  const [showOpening, setShowOpening] = useState(true);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [whatsNewOpen, setWhatsNewOpen] = useState(false);
  const [detailExercise, setDetailExercise] = useState(null);
  const [activeSession, setActiveSession] = useState(null);
  const [summaryModal, setSummaryModal] = useState(null);
  const [levelUpBanner, setLevelUpBanner] = useState(null);
  const [toast, setToast] = useState(null);
  const [confirmState, setConfirmState] = useState(null);
  const [online, setOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const pendingEventRef = useRef(null);

  const showToast = useCallback((text, tone = 'info') => {
    setToast({ text, tone, id: Date.now() });
  }, []);

  const {
    authReady,
    handleRegister,
    handleLogin,
    handleLogout,
  } = useSupabaseMraAuth({
    state,
    setState,
    createInitialState,
    mergeWithDefaults,
    showToast,
  });


  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  // Persist state safely
  useEffect(() => {
    if (state) {
    const storageKey = getStateStorageKey(state);
    if (storageKey) safeStorageSet(storageKey, JSON.stringify(state));
  }
}, [state]);

  // Notify migration once
  useEffect(() => {
    if (initialLoad.migratedFrom) {
      showToast(`Data berhasil dimigrasi otomatis ke ${APP_NAME} v${APP_VERSION}!`, 'success');
    }
  }, [initialLoad.migratedFrom, showToast]);

  // Online / Offline detector
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); };
  }, []);

  // Ctrl+K Unified Search shortcut
  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Trigger deferred side effects safely outside state updaters (StrictMode safe!)
  useEffect(() => {
    if (!pendingEventRef.current) return;
    const evt = pendingEventRef.current;
    pendingEventRef.current = null;
    if (evt.type === 'levelup') {
      playUiTone('levelup', state?.settings?.soundEnabled !== false);
      triggerHaptic(55, state?.settings?.hapticsEnabled !== false);
      setLevelUpBanner(evt.payload);
    } else if (evt.toast) {
      showToast(evt.toast.text, evt.toast.tone);
    }
  });

  const theme = getTheme(state?.settings?.themePreset || 'dark_blue', state?.settings?.accentOverride || '');
  const motion = useMotionConfig(state?.settings);
  const smartHeader = useSmartScrollHeader();

  // Dynamic tab title
  useEffect(() => {
    document.title = `${APP_NAME} v${APP_VERSION} — ${APP_TAGLINE}`;
  }, []);

  // Derived stats
  const progression = PROGRESSION_CONFIG.getLevelFromExp(state?.totalExp || 0);
  const rank = PROGRESSION_CONFIG.getRank(progression.level);
  const streakSnap = useMemo(() => (state ? computeStreakSnapshot(state) : computeStreakSnapshot(createInitialState())), [state]);

  // Show What's New once per version upgrade
  useEffect(() => {
    if (state && !showOpening && state.isAuthenticated && state.settings?.whatsNewSeenVersion !== APP_VERSION) {
      const t = setTimeout(() => setWhatsNewOpen(true), 420);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [state?.isAuthenticated, state?.settings?.whatsNewSeenVersion, showOpening]);

  const closeWhatsNew = () => {
    setWhatsNewOpen(false);
    setState((prev) => prev ? { ...prev, settings: { ...prev.settings, whatsNewSeenVersion: APP_VERSION } } : prev);
  };

  // Safe exercise inspector + recently viewed tracking
  const handleInspectExercise = useCallback((ex) => {
    if (!ex || !ex.id) return;
    setDetailExercise(ex);
    setState((prev) => {
      if (!prev) return prev;
      const nextRec = [ex.id, ...(prev.recentlyViewed || []).filter((id) => id !== ex.id)].slice(0, 8);
      return { ...prev, recentlyViewed: nextRec };
    });
  }, []);

  // Core handlers

  // Handler autentikasi dikelola oleh useSupabaseMraAuth.



  const handleToggleTheme = () => {
    setState((prev) => {
      if (!prev) return prev;
      const nextPreset = prev.settings.themePreset === 'light' ? 'dark_blue' : 'light';
      return { ...prev, settings: { ...prev.settings, themePreset: nextPreset, accentOverride: '' } };
    });
  };

  const commitStateWithAchievements = (updater) => {
    setState((prev) => {
      if (!prev) return prev;
      const { nextState, expMeta, toastMsg } = updater(prev);
      const achRes = evaluateAchievementsAndRewards(nextState);
      const finalState = achRes.nextState;
      const snap = computeStreakSnapshot(finalState);
      finalState.streak = { ...finalState.streak, currentStreak: snap.currentStreak, bestStreak: snap.bestStreak, totalActiveDays: snap.totalActiveDays };

      if (expMeta?.leveledUp || achRes.leveledUpFromAch) {
        pendingEventRef.current = {
          type: 'levelup',
          payload: {
            newLevel: Math.max(expMeta?.newLevel || 1, achRes.maxNewLevel || 1),
            rank: PROGRESSION_CONFIG.getRank(Math.max(expMeta?.newLevel || 1, achRes.maxNewLevel || 1)),
            achUnlocked: achRes.newlyUnlocked,
          },
        };
      } else if (toastMsg) {
        pendingEventRef.current = { type: 'toast', toast: toastMsg };
      }
      return finalState;
    });
  };

  const handleStartSession = (exercises, title = 'Sesi Latihan') => {
    const valid = (exercises || []).filter(Boolean);
    if (valid.length === 0) { showToast('Belum ada gerakan valid dalam sesi ini.', 'warning'); return; }
    const setsMap = {};
    valid.forEach((ex) => {
      const m = String(ex.prescription || '').match(/(\d+)\s*(?:set|×)/i);
      const count = m ? Math.max(1, Math.min(6, Number(m[1]))) : 3;
      setsMap[ex.id] = Array.from({ length: count }, () => ({ done: false }));
    });
    setActiveSession({ title, startedAt: Date.now(), currentIndex: 0, exercises: valid, setsMap });
    setActiveTab('workout');
  };

  const handleFinishSession = (durationSec, completedSets) => {
    if (!activeSession) return;
    const sess = activeSession;
    setActiveSession(null);
    const categories = Array.from(new Set(sess.exercises.map((e) => e.category)));
    const expAmount = Math.min(PROGRESSION_CONFIG.maxWorkoutExp, PROGRESSION_CONFIG.workoutBaseExp + completedSets * PROGRESSION_CONFIG.expPerCompletedSet);
    const attrDeltas = {};
    categories.forEach((cat) => {
      const bonuses = PROGRESSION_CONFIG.categoryAttributeMap[cat] || {};
      Object.entries(bonuses).forEach(([k, v]) => { attrDeltas[k] = (attrDeltas[k] || 0) + v; });
    });
    const wId = `wo-${Date.now()}`;
    const todayISO = formatDateInTimezone(new Date(), state?.streak?.timezone || DEFAULT_TIMEZONE);

    commitStateWithAchievements((prev) => {
      const newWorkout = {
        id: wId,
        title: sess.title,
        date: todayISO,
        durationSec,
        completedSets,
        categories,
        expGained: expAmount,
        completed: true,
        exercises: sess.exercises.map((ex) => ({
          id: ex.id,
          name: ex.name,
          category: ex.category,
          completedSets: (sess.setsMap[ex.id] || []).filter((s) => s.done).length,
        })),
      };
      const expRes = applyExpAward(prev, { sourceId: `workout:${wId}`, amount: expAmount, label: `Sesi: ${sess.title}`, attrDeltas });
      const activeDates = Array.from(new Set([...(prev.streak.activeDates || []), todayISO])).sort();
      return {
        nextState: {
          ...expRes.nextState,
          workouts: [newWorkout, ...prev.workouts],
          streak: { ...prev.streak, activeDates },
        },
        expMeta: expRes,
        toastMsg: { text: `Sesi selesai! +${expAmount} XP & Fire Streak diperbarui.`, tone: 'success' },
      };
    });

    setSummaryModal({ title: sess.title, durationSec, completedSets, expAmount, categories });
  };

  const handleToggleRestToday = () => {
    const todayISO = formatDateInTimezone(new Date(), state?.streak?.timezone || DEFAULT_TIMEZONE);
    commitStateWithAchievements((prev) => {
      const exists = (prev.restDays || []).includes(todayISO);
      const nextRest = exists ? prev.restDays.filter((d) => d !== todayISO) : [...prev.restDays, todayISO];
      return {
        nextState: { ...prev, restDays: nextRest, streak: { ...prev.streak, restDates: nextRest } },
        toastMsg: { text: exists ? 'Rest Day dibatalkan.' : 'Rest Day dicatat! Streak tetap aman.', tone: 'success' },
      };
    });
  };

  const handleUpdateSettings = (patch) => {
    setState((prev) => prev ? { ...prev, settings: { ...prev.settings, ...patch } } : prev);
  };

  const handleUpdateStreak = (patch) => {
    setState((prev) => {
      if (!prev) return prev;
      const merged = { ...prev, streak: { ...prev.streak, ...patch } };
      const snap = computeStreakSnapshot(merged);
      return { ...merged, streak: { ...merged.streak, currentStreak: snap.currentStreak, bestStreak: snap.bestStreak, totalActiveDays: snap.totalActiveDays } };
    });
  };

  const handleRequestStreakNotif = async () => {
    try {
      if (typeof Notification === 'undefined') { showToast('Browser ini tidak mendukung Web Notification.', 'warning'); return; }
      const perm = await Notification.requestPermission();
      handleUpdateStreak({ notificationPermission: perm });
      showToast(`Status izin notifikasi: ${perm}`, 'info');
    } catch { showToast('Izin notifikasi tidak tersedia.', 'warning'); }
  };

  const handleExportJSON = () => {
    if (!state) return;
    const ok = safeDownloadFile(JSON.stringify(state, null, 2), `mra-gym-v${APP_VERSION}-backup-${localDateISO()}.json`, 'application/json');
    showToast(ok ? 'Backup JSON berhasil diunduh!' : 'Gagal mengunduh backup JSON.', ok ? 'success' : 'danger');
  };

  const handleExportCSV = () => {
    if (!state) return;
    const rows = ['Tanggal,Judul,Durasi(Menit),Set Selesai,Kategori,XP'];
    state.workouts.forEach((w) => rows.push(`"${w.date}","${String(w.title).replace(/"/g, '""')}",${Math.round((w.durationSec || 0) / 60)},${w.completedSets || 0},"${(w.categories || []).join(';')}",${w.expGained || 0}`));
    const ok = safeDownloadFile(rows.join('\n'), `mra-gym-v${APP_VERSION}-workouts-${localDateISO()}.csv`, 'text/csv;charset=utf-8;');
    showToast(ok ? 'Export CSV berhasil diunduh!' : 'Gagal mengunduh CSV.', ok ? 'success' : 'danger');
  };

  const handleImportJSON = (file) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}'));
        setState(mergeWithDefaults(parsed));
        showToast('Backup JSON berhasil dipulihkan!', 'success');
      } catch {
        showToast('File JSON tidak valid atau rusak.', 'danger');
      }
    };
    reader.readAsText(file);
  };

  const quickBottomNav = [
    { id: 'dashboard', label: 'Home', icon: Home },
    { id: 'workout', label: 'Workout', icon: Dumbbell },
    { id: 'streak', label: 'Streak', icon: Flame },
    { id: 'quests', label: 'Quest', icon: ScrollText },
    { id: 'stats', label: 'Statistik', icon: BarChart3 },
  ];

  const renderCurrentView = () => {
    if (activeSession) {
      return (
        <ActiveSessionView
          session={activeSession}
          onUpdateSession={setActiveSession}
          onFinish={handleFinishSession}
          onCancel={() => setConfirmState({ title: 'Batalkan Sesi?', message: 'Progres sesi yang belum selesai tidak akan disimpan.', danger: true, onConfirm: () => { setActiveSession(null); setConfirmState(null); } })}
          onInspectExercise={handleInspectExercise}
          soundEnabled={state.settings.soundEnabled}
          hapticsEnabled={state.settings.hapticsEnabled}
          theme={theme}
          reducedMotion={motion.reducedMotion}
        />
      );
    }

    switch (activeTab) {
      case 'dashboard':
        return (
          <DashboardView
            state={state}
            progression={progression}
            rank={rank}
            streakSnap={streakSnap}
            onNavigate={setActiveTab}
            onStartQuick={(tpl) => handleStartSession(tpl.exerciseNames.map(findExerciseByName), tpl.title)}
            onToggleRestToday={handleToggleRestToday}
            onInspectExercise={handleInspectExercise}
            theme={theme}
            reducedMotion={motion.reducedMotion}
          />
        );
      case 'streak':
        return <StreakView state={state} streakSnap={streakSnap} onUpdateStreak={handleUpdateStreak} onToggleRestToday={handleToggleRestToday} onRequestPermission={handleRequestStreakNotif} theme={theme} reducedMotion={motion.reducedMotion} />;
      case 'workout':
        return (
          <WorkoutView
            state={state}
            onStart={handleStartSession}
            onInspectExercise={handleInspectExercise}
            onToggleFav={(exId) => setState((prev) => ({ ...prev, favoriteExercises: prev.favoriteExercises.includes(exId) ? prev.favoriteExercises.filter((id) => id !== exId) : [...prev.favoriteExercises, exId] }))}
            onSaveCustomTemplate={(tpl) => { setState((prev) => ({ ...prev, customTemplates: [tpl, ...prev.customTemplates] })); showToast('Template kustom disimpan!', 'success'); }}
            onDeleteCustomTemplate={(id) => setState((prev) => ({ ...prev, customTemplates: prev.customTemplates.filter((t) => t.id !== id) }))}
            onUpdateSettings={handleUpdateSettings}
            theme={theme}
          />
        );
      case 'muscle_map':
        return <MuscleMapView onInspectExercise={handleInspectExercise} onStart={handleStartSession} theme={theme} />;
      case 'planner':
        return (
          <SmartPlannerView
            state={state}
            onStart={handleStartSession}
            onSavePlan={(pl) => { setState((prev) => ({ ...prev, workoutPlans: [pl, ...prev.workoutPlans] })); showToast('Rencana latihan disimpan!', 'success'); }}
            onDeletePlan={(id) => setState((prev) => ({ ...prev, workoutPlans: prev.workoutPlans.filter((p) => p.id !== id) }))}
            onInspectExercise={handleInspectExercise}
          />
        );
      case 'status':
        return <StatusView state={state} progression={progression} rank={rank} theme={theme} />;
      case 'quests':
        return (
          <QuestView
            state={state}
            streakSnap={streakSnap}
            onCompleteManualQuest={(qId) => setState((prev) => ({ ...prev, manualQuestProgress: { ...(prev.manualQuestProgress || {}), [qId]: (prev.manualQuestProgress?.[qId] || 0) + 1 } }))}
            onClaimQuest={(q) => commitStateWithAchievements((prev) => {
              if (prev.claimedQuests?.[q.id]) return { nextState: prev };
              const expRes = applyExpAward(prev, { sourceId: `quest:${q.id}`, amount: q.exp, label: `Quest: ${q.title}`, attrDeltas: q.attrBonus || {} });
              const nextOwned = q.rewardItem && !expRes.nextState.ownedItems.includes(q.rewardItem) ? [...expRes.nextState.ownedItems, q.rewardItem] : expRes.nextState.ownedItems;
              return { nextState: { ...expRes.nextState, ownedItems: nextOwned, claimedQuests: { ...prev.claimedQuests, [q.id]: new Date().toISOString() } }, expMeta: expRes, toastMsg: { text: `Quest selesai! +${q.exp} XP diklaim.`, tone: 'success' } };
            })}
            onAddCustomQuest={(q) => { setState((prev) => ({ ...prev, customQuests: [q, ...(prev.customQuests || [])] })); showToast('Custom Quest ditambahkan!', 'success'); }}
            onDeleteCustomQuest={(id) => setState((prev) => ({ ...prev, customQuests: prev.customQuests.filter((q) => q.id !== id) }))}
          />
        );
      case 'dungeons':
        return (
          <DungeonView
            state={state}
            progression={progression}
            onToggleDungeonStep={(dgId, idx) => setState((prev) => {
              const cur = prev.dungeonProgress?.[dgId] || [];
              const next = cur.includes(idx) ? cur.filter((x) => x !== idx) : [...cur, idx];
              return { ...prev, dungeonProgress: { ...(prev.dungeonProgress || {}), [dgId]: next } };
            })}
            onCompleteDungeon={(dg) => commitStateWithAchievements((prev) => {
              const clearKey = `${dg.id}:${Date.now()}`;
              const expRes = applyExpAward(prev, { sourceId: `dungeon:${clearKey}`, amount: dg.exp, label: `Dungeon: ${dg.title}`, attrDeltas: dg.attrBonus || {} });
              const nextOwned = dg.rewardItem && !expRes.nextState.ownedItems.includes(dg.rewardItem) ? [...expRes.nextState.ownedItems, dg.rewardItem] : expRes.nextState.ownedItems;
              return {
                nextState: {
                  ...expRes.nextState,
                  ownedItems: nextOwned,
                  dungeonProgress: { ...(prev.dungeonProgress || {}), [dg.id]: [] },
                  dungeonHistory: [{ id: clearKey, dungeonId: dg.id, title: dg.title, date: new Date().toISOString() }, ...(prev.dungeonHistory || [])],
                },
                expMeta: expRes,
                toastMsg: { text: `${dg.title} selesai! +${dg.exp} XP diperoleh.`, tone: 'success' },
              };
            })}
            theme={theme}
          />
        );
      case 'achievements':
        return <AchievementView state={state} theme={theme} />;
      case 'inventory':
        return (
          <InventoryView
            state={state}
            onEquipItem={(item) => {
              setState((prev) => ({
                ...prev,
                equipped: {
                  ...prev.equipped,
                  ...(item.type === 'Avatar Frame' ? { frame: item.id } : {}),
                  ...(item.type === 'Title' ? { title: item.id } : {}),
                  ...(item.type === 'Profile Background' ? { background: item.id } : {}),
                },
              }));
              showToast(`${item.name} dipasang!`, 'success');
            }}
          />
        );
      case 'body':
        return (
          <BodyAnalyticsView
            state={state}
            onAddMeasurement={(m) => { setState((prev) => ({ ...prev, measurements: [m, ...prev.measurements] })); showToast('Pengukuran tubuh disimpan!', 'success'); }}
            onDeleteMeasurement={(id) => setState((prev) => ({ ...prev, measurements: prev.measurements.filter((m) => m.id !== id) }))}
            theme={theme}
          />
        );
      case 'nutrition':
        return (
          <NutritionRecoveryView
            state={state}
            streakSnap={streakSnap}
            onAddWater={() => setState((prev) => {
              const tISO = formatDateInTimezone(new Date(), prev.streak.timezone || DEFAULT_TIMEZONE);
              const cur = prev.waterToday?.date === tISO ? prev.waterToday.count : 0;
              return { ...prev, waterToday: { ...(prev.waterToday || {}), date: tISO, count: cur + 1, personalTarget: prev.waterToday?.personalTarget || 6 } };
            })}
            onResetWater={() => setState((prev) => ({ ...prev, waterToday: { ...(prev.waterToday || {}), date: streakSnap.todayISO, count: 0 } }))}
            onAddHealthLog={(hl) => { setState((prev) => ({ ...prev, healthLogs: [hl, ...prev.healthLogs] })); showToast('Jurnal pemulihan disimpan!', 'success'); }}
            onDeleteHealthLog={(id) => setState((prev) => ({ ...prev, healthLogs: prev.healthLogs.filter((h) => h.id !== id) }))}
            onToggleRestToday={handleToggleRestToday}
          />
        );
      case 'stats':
        return <StatisticsView state={state} streakSnap={streakSnap} onInspectExercise={handleInspectExercise} theme={theme} />;
      case 'history':
        return (
          <HistoryView
            state={state}
            streakSnap={streakSnap}
            onDeleteWorkout={(id) => setConfirmState({ title: 'Hapus Riwayat Sesi?', message: 'Sesi yang dihapus tidak dapat dikembalikan.', danger: true, onConfirm: () => { setState((prev) => ({ ...prev, workouts: prev.workouts.filter((w) => w.id !== id) })); setConfirmState(null); } })}
            onExportJSON={handleExportJSON}
            onExportCSV={handleExportCSV}
            onImportJSON={handleImportJSON}
          />
        );
      case 'ai':
        return (
          <MraAiView
            state={state}
            streakSnap={streakSnap}
            onAddAiMsg={(msg) => setState((prev) => ({ ...prev, aiHistory: [...(prev.aiHistory || []), msg].slice(-40) }))}
            onClearAi={() => setState((prev) => ({ ...prev, aiHistory: [] }))}
            onInspectExercise={handleInspectExercise}
          />
        );
      case 'ambience':
        return <MraAmbienceView soundEnabled={state.settings.soundEnabled} />;
      case 'profile':
        return <ProfileView state={state} progression={progression} rank={rank} onUpdateProfile={(p) => { setState((prev) => ({ ...prev, profile: { ...prev.profile, ...p } })); showToast('Profil diperbarui!', 'success'); }} onOpenWhatsNew={() => setWhatsNewOpen(true)} />;
      case 'settings':
        return (
          <SettingsView
            state={state}
            onUpdateSettings={handleUpdateSettings}
            onResetData={() => setConfirmState({ title: 'Reset Semua Data Lokal?', message: 'Seluruh progres, riwayat latihan, streak, dan profil di perangkat ini akan dihapus bersih.', danger: true, onConfirm: () => { const activeKey = getStateStorageKey(state);
if (activeKey) safeStorageRemove(activeKey);

const legacyRaw = safeStorageGet(STORAGE_KEY);
if (legacyRaw) {
  try {
    const legacyState = JSON.parse(legacyRaw);
    const activeEmail = String(state?.profile?.email || '').trim().toLowerCase();
    const legacyEmail = String(legacyState?.profile?.email || '').trim().toLowerCase();
    if (activeEmail && activeEmail === legacyEmail) {
      safeStorageRemove(STORAGE_KEY);
    }
  } catch {
    // Abaikan data lama yang tidak valid.
  }
} setState(null); setConfirmState(null); showToast('Data lokal berhasil direset.', 'info'); } })}
            onLogout={handleLogout}
            onOpenWhatsNew={() => setWhatsNewOpen(true)}
          />
        );
      default:
        return null;
    }
  };

  // Auth Gate

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="mra-text-muted text-sm">Memeriksa sesi akun...</div>
      </div>
    );
  }

  if (!state || !state.isAuthenticated) {
    return (
      <div className="min-h-screen mra-root">
        <GlobalStyles theme={theme} motionIntensity={motion.intensity} highContrast={state?.settings?.highContrast} textSize={state?.settings?.textSize} />
        <AuthScreen
          hasExistingAccount={Boolean(state)}
          savedEmail={safeStorageGet(REMEMBER_EMAIL_KEY) || ''}
          onLogin={handleLogin}
          onRegister={handleRegister}
          theme={theme}
          onToggleTheme={handleToggleTheme}
        />
      </div>
    );
  }

  const currentTabMeta = ALL_NAV_ITEMS.find((n) => n.id === activeTab) || ALL_NAV_ITEMS[0];

  const renderSidebarContent = (isMobile = false) => (
    <div className="flex flex-col h-full p-3.5 gap-3">
      <div className="flex items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-2.5 min-w-0">
          <MraGymLogo size={38} customLogoUrl={state.brandLogoDataUrl} theme={theme} />
          <div className="min-w-0">
            <div className="font-display text-sm font-extrabold tracking-wider mra-text truncate">{APP_NAME}</div>
            <div className="text-[9px] font-display tracking-[0.2em]" style={{ color: 'var(--accent-primary)' }}>v{APP_VERSION}</div>
          </div>
        </div>
        {isMobile && (
          <button onClick={() => setDrawerOpen(false)} className="p-2 rounded-xl mra-surface-sub mra-text-muted"><X className="w-4 h-4" /></button>
        )}
      </div>

      <button onClick={() => { setSearchOpen(true); setDrawerOpen(false); }} className="w-full mra-surface-sub rounded-xl px-3 py-2 text-xs mra-text-muted flex items-center justify-between hover:border-[var(--accent-primary)] transition-colors">
        <span className="inline-flex items-center gap-2"><Search className="w-3.5 h-3.5" /> Cari...</span>
        <span className="text-[9px] font-mono px-1.5 py-0.5 rounded mra-card">Ctrl+K</span>
      </button>

      {/* Grouped Navigation Sections (Super clean icon alignment!) */}
      <nav className="flex-1 overflow-y-auto space-y-4 pr-0.5">
        {NAV_GROUPS.map((grp) => (
          <div key={grp.group} className="space-y-1">
            <div className="px-2.5 text-[9px] font-display uppercase tracking-[0.18em] mra-text-muted">{grp.group}</div>
            {grp.items.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => { setActiveTab(item.id); setDrawerOpen(false); }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-medium transition-all"
                  style={{
                    background: active ? 'var(--accent-soft)' : 'transparent',
                    color: active ? 'var(--accent-primary)' : 'var(--text-secondary)',
                    border: `1px solid ${active ? 'var(--accent-border)' : 'transparent'}`,
                  }}
                >
                  <span
                    className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-all"
                    style={{
                      background: active ? 'var(--card-background-alt)' : 'var(--surface-secondary)',
                      color: active ? 'var(--accent-primary)' : 'var(--text-muted)',
                    }}
                  >
                    <Icon className="w-4 h-4" />
                  </span>
                  <span className="truncate flex-1 text-left">{item.label}</span>
                  {item.id === 'streak' && streakSnap.isActiveVisual && (
                    <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded-full" style={{ background: 'rgba(249,115,22,0.18)', color: 'var(--flame-a)' }}>
                      {streakSnap.currentStreak}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Bottom Mini Profile */}
      <button onClick={() => { setActiveTab('profile'); setDrawerOpen(false); }} className="p-2.5 rounded-2xl mra-surface-sub flex items-center gap-2.5 text-left hover:border-[var(--accent-primary)] transition-all">
        <RankEmblem rankId={rank.id} size={34} />
        <div className="min-w-0 flex-1">
          <div className="text-xs font-bold mra-text truncate">{state.profile.name}</div>
          <div className="text-[10px] font-mono mra-text-muted">Lv {progression.level} • {rank.name}</div>
        </div>
        <ChevronRight className="w-3.5 h-3.5 mra-text-muted shrink-0" />
      </button>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col lg:flex-row mra-root">
      <GlobalStyles theme={theme} motionIntensity={motion.intensity} highContrast={state.settings.highContrast} textSize={state.settings.textSize} />

      {showOpening && (
        <CinematicOpening onComplete={() => setShowOpening(false)} reducedMotion={motion.reducedMotion} customLogoUrl={state.brandLogoDataUrl} theme={theme} />
      )}

      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 lg:left-0 z-30 mra-sidebar border-r mra-border-right">
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setDrawerOpen(false)} />
          <aside className="relative w-72 max-w-[85vw] h-full mra-sidebar border-r mra-border-right z-10 mra-modal-panel-in">
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen">
        {/* Smart Scroll Header */}
        <header
          className={`sticky top-0 z-20 px-4 sm:px-6 h-16 flex items-center justify-between gap-3 mra-header border-b mra-border-bottom transition-transform duration-300 ${smartHeader.hidden && !activeSession ? '-translate-y-full' : 'translate-y-0'}`}
          style={{ boxShadow: smartHeader.scrolled ? '0 10px 30px -18px var(--shadow-color)' : 'none' }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <button onClick={() => setDrawerOpen(true)} className="lg:hidden p-2 rounded-xl mra-surface-sub mra-text shrink-0" aria-label="Buka Menu">
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="font-display text-sm sm:text-base font-extrabold mra-text truncate">{currentTabMeta.label}</div>
              <div className="text-[10px] mra-text-muted hidden sm:block truncate">{APP_NAME} v{APP_VERSION} • {APP_TAGLINE}</div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button onClick={() => setSearchOpen(true)} className="p-2 rounded-xl mra-surface-sub mra-text-secondary hover:mra-text" aria-label="Pencarian">
              <Search className="w-4 h-4" />
            </button>
            <button
              onClick={() => setActiveTab('streak')}
              className="px-2.5 py-1.5 rounded-xl mra-surface-sub inline-flex items-center gap-1.5 text-xs font-mono font-bold"
              style={{ borderColor: streakSnap.isActiveVisual ? 'var(--flame-a)' : 'var(--border-color)' }}
              title="Fire Streak"
            >
              <StreakFlameIcon active={streakSnap.isActiveVisual} animated={streakSnap.flameAnimationEnabled && !motion.reducedMotion} size={18} theme={theme} />
              <span className="mra-text">{streakSnap.currentStreak}</span>
            </button>
            <button onClick={handleToggleTheme} className="p-2 rounded-xl mra-surface-sub mra-text-secondary hover:mra-text" aria-label="Ganti Mode Terang/Gelap">
              {theme.isLight ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>
            <span className="hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] mra-surface-sub mra-text-muted" title={online ? 'Online' : 'Offline'}>
              {online ? <Wifi className="w-3.5 h-3.5" style={{ color: 'var(--success)' }} /> : <WifiOff className="w-3.5 h-3.5" style={{ color: 'var(--warning)' }} />}
            </span>
          </div>
        </header>

        {/* Active Page Canvas */}
        <main className={`flex-1 w-full max-w-7xl mx-auto p-3.5 sm:p-5 lg:p-6 ${activeSession ? 'pb-10' : 'pb-24 lg:pb-10'}`}>
          <div key={activeSession ? 'session' : activeTab} className="mra-page-enter">
            {renderCurrentView()}
          </div>
        </main>

        {/* Bottom Navigation (Smartphone Android Ergonomic Touch Targets — Fixed & Completed!) */}
        {!activeSession && (
          <nav className="fixed bottom-0 left-0 right-0 lg:hidden z-20 mra-bottom-nav border-t mra-border-top px-2 py-1.5 flex justify-around items-center">
            {quickBottomNav.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className="flex flex-col items-center justify-center gap-0.5 px-3 py-1.5 rounded-xl min-w-[60px] transition-all active:scale-95"
                  style={{
                    color: active ? 'var(--accent-primary)' : 'var(--text-muted)',
                    background: active ? 'var(--accent-soft)' : 'transparent',
                  }}
                >
                  <Icon className="w-5 h-5" />
                  <span className="text-[10px] font-semibold tracking-tight">{item.label}</span>
                </button>
              );
            })}
          </nav>
        )}
      </div>

      {/* GLOBAL MODALS */}
      <UnifiedSearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        state={state}
        onNavigate={setActiveTab}
        onInspectExercise={handleInspectExercise}
      />

      <WhatsNewModal open={whatsNewOpen} onClose={closeWhatsNew} />

      <ExerciseDetailModal
        exercise={detailExercise}
        onClose={() => setDetailExercise(null)}
        onStart={handleStartSession}
        isFav={detailExercise ? (state.favoriteExercises || []).includes(detailExercise.id) : false}
        onToggleFav={(exId) => setState((prev) => ({
          ...prev,
          favoriteExercises: prev.favoriteExercises.includes(exId) ? prev.favoriteExercises.filter((id) => id !== exId) : [...prev.favoriteExercises, exId],
        }))}
        onSelectExercise={handleInspectExercise}
        theme={theme}
        reducedMotion={motion.reducedMotion}
      />

      {/* Workout Summary Modal */}
      <AnimatedModal open={Boolean(summaryModal)} onClose={() => setSummaryModal(null)} zIndexClass="z-[86]">
        {summaryModal && (
          <div className="space-y-4 text-center">
            <div className="w-16 h-16 rounded-2xl mx-auto flex items-center justify-center" style={{ background: 'var(--success-soft)', color: 'var(--success)' }}>
              <CheckCircle2 className="w-9 h-9" />
            </div>
            <div>
              <span className="mra-pill text-[9px] font-display font-bold px-2.5 py-0.5 rounded-full">SESI SELESAI!</span>
              <h3 className="font-display text-lg font-extrabold mra-text mt-1.5">{summaryModal.title}</h3>
              <p className="text-xs mra-text-muted mt-0.5">Kerja bagus! Tubuhmu semakin kuat & konsisten.</p>
            </div>
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className="p-3 rounded-xl mra-surface-sub"><div className="text-[9px] mra-text-muted">Durasi</div><div className="font-display font-bold mra-text mt-0.5">{Math.max(1, Math.round(summaryModal.durationSec / 60))} mnt</div></div>
              <div className="p-3 rounded-xl mra-surface-sub"><div className="text-[9px] mra-text-muted">Set</div><div className="font-display font-bold mra-text mt-0.5">{summaryModal.completedSets}</div></div>
              <div className="p-3 rounded-xl mra-surface-sub"><div className="text-[9px] mra-text-muted">Bonus XP</div><div className="font-display font-bold mt-0.5" style={{ color: 'var(--accent-primary)' }}>+{summaryModal.expAmount}</div></div>
            </div>
            <button onClick={() => setSummaryModal(null)} className="w-full mra-btn-primary py-2.5 rounded-xl text-xs font-display font-bold">Lanjut</button>
          </div>
        )}
      </AnimatedModal>

      {/* Level Up Celebration Modal */}
      <AnimatedModal open={Boolean(levelUpBanner)} onClose={() => setLevelUpBanner(null)} zIndexClass="z-[88]" borderColor="var(--accent-primary)">
        {levelUpBanner && (
          <div className="space-y-4 text-center py-2">
            <div className="flex justify-center"><RankEmblem rankId={levelUpBanner.rank.id} size={96} /></div>
            <div>
              <span className="mra-pill text-[10px] font-display font-bold px-3 py-0.5 rounded-full">LEVEL UP!</span>
              <h3 className="font-display text-2xl font-extrabold mra-text mt-2">Level {levelUpBanner.newLevel}</h3>
              <p className="text-xs font-semibold mt-0.5" style={{ color: 'var(--accent-primary)' }}>{levelUpBanner.rank.name}</p>
            </div>
            {levelUpBanner.achUnlocked?.length > 0 && (
              <div className="p-3 rounded-xl mra-surface-sub text-[11px] mra-text-secondary">
                Achievement Baru: <strong>{levelUpBanner.achUnlocked.map((a) => a.name).join(', ')}</strong>
              </div>
            )}
            <button onClick={() => setLevelUpBanner(null)} className="w-full mra-btn-primary py-2.5 rounded-xl text-xs font-display font-bold tracking-wider">MANTAP, LANJUTKAN!</button>
          </div>
        )}
      </AnimatedModal>

      {/* Confirm Dialog */}
      <ConfirmModal
        open={Boolean(confirmState)}
        title={confirmState?.title || ''}
        message={confirmState?.message || ''}
        danger={confirmState?.danger}
        onConfirm={confirmState?.onConfirm}
        onCancel={() => setConfirmState(null)}
      />

      {/* Toast Notification */}
      {toast && (
        <div
          key={toast.id}
          className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-[95] px-4 py-2.5 rounded-2xl text-xs font-semibold shadow-2xl border backdrop-blur-md mra-modal-panel-in max-w-[90vw] text-center"
          style={{
            background: toast.tone === 'success' ? 'var(--success-soft)' : toast.tone === 'danger' ? 'var(--danger-soft)' : toast.tone === 'warning' ? 'var(--warning-soft)' : 'var(--modal-background)',
            borderColor: toast.tone === 'success' ? 'var(--success)' : toast.tone === 'danger' ? 'var(--danger)' : toast.tone === 'warning' ? 'var(--warning)' : 'var(--accent-border)',
            color: 'var(--text-primary)',
          }}
        >
          {toast.text}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <AppErrorBoundary>
      <MraGymApp />
    </AppErrorBoundary>
  );
}