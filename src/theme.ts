import { useEffect, useState } from 'react';

export type ThemeId = 'darkpro' | 'light';

export const THEMES: { id: ThemeId; name: string; desc: string; swatch: string[] }[] = [
  { id: 'darkpro', name: 'Gelap (Jarvis)', desc: 'Futuristik, enak dimata', swatch: ['#0b0f1a', '#3b82f6', '#22c55e'] },
  { id: 'light', name: 'Terang', desc: 'Simple & segar', swatch: ['#ffffff', '#2563eb', '#16a34a'] },
];

// migrasi tema lama: gold/cyber → darkpro
const norm = (t: string | null): ThemeId =>
  t === 'light' ? 'light' : t === 'darkpro' ? 'darkpro' : t ? 'darkpro' : 'light';

export const getTheme = (): ThemeId => norm(localStorage.getItem('theme'));
// setTheme + event agar halaman yang sudah terbuka ikut berubah
export const setTheme = (t: ThemeId) => {
  localStorage.setItem('theme', t);
  document.documentElement.setAttribute('data-theme', t);
  window.dispatchEvent(new CustomEvent('themechange', { detail: t }));
};

// wallpaper: pasang <img class="wpbg"> + body.wp, ganti day/night sesuai jam
export function applyWallpaper(on: boolean) {
  localStorage.setItem('wp', on ? '1' : '0');
  let el = document.querySelector('.wpbg') as HTMLImageElement | null;
  if (on && !el) {
    el = document.createElement('img');
    el.className = 'wpbg';
    el.alt = '';
    document.body.appendChild(el);
  }
  if (!on && el) el.remove();
  document.body.classList.toggle('wp', on);
  document.documentElement.classList.toggle('wp', on);
  if (on && el && !el.src) el.src = document.documentElement.getAttribute('data-time') === 'night' ? './night.jpg' : './day.jpg';
}
export const wallOn = () => localStorage.getItem('wp') !== '0'; // default: AKTIF
export const setTimeOfDay = (night: boolean) => {
  document.documentElement.setAttribute('data-time', night ? 'night' : 'day');
  // swap juga src wallpaper full-bleed
  const img = document.querySelector('.wpbg') as HTMLImageElement | null;
  if (img) img.src = night ? './night.jpg' : './day.jpg';
};
export const useTheme = (): ThemeId => {
  const [t, setT] = useState<ThemeId>(getTheme());
  useEffect(() => {
    const h = (e: Event) => setT((e as CustomEvent).detail);
    window.addEventListener('themechange', h);
    return () => window.removeEventListener('themechange', h);
  }, []);
  return t;
};
// terapkan tema tersimpan saat app dibuka
document.documentElement.setAttribute('data-theme', getTheme());
