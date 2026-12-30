import { useEffect, useState } from 'react';

export type ThemeId = 'darkpro' | 'light' | 'gold';

export const THEMES: { id: ThemeId; name: string; desc: string; swatch: string[] }[] = [
  { id: 'light', name: 'Terang', desc: 'Bersih & segar', swatch: ['#f5f7f5', '#167a58', '#ffffff'] },
  { id: 'darkpro', name: 'Gelap', desc: 'Nyaman di malam hari', swatch: ['#10151d', '#75d6ad', '#202a35'] },
  { id: 'gold', name: 'Emas', desc: 'Hangat & elegan', swatch: ['#f6f0e3', '#9a7126', '#fffaf1'] },
];

const norm = (value: string | null): ThemeId => {
  if (value === 'light' || value === 'gold' || value === 'darkpro') return value;
  return 'light';
};

export const getTheme = (): ThemeId => norm(localStorage.getItem('theme'));
export const setTheme = (theme: ThemeId) => {
  localStorage.setItem('theme', theme);
  document.documentElement.setAttribute('data-theme', theme);
  window.dispatchEvent(new CustomEvent('themechange', { detail: theme }));
};

const DB_NAME = 'fintra-personalization';
const STORE = 'wallpapers';
const openWallpaperDb = (): Promise<IDBDatabase> => new Promise((resolve, reject) => {
  const request = indexedDB.open(DB_NAME, 1);
  request.onupgradeneeded = () => {
    if (!request.result.objectStoreNames.contains(STORE)) request.result.createObjectStore(STORE);
  };
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error);
});

const wallpaperBlob = async (): Promise<Blob | undefined> => {
  const db = await openWallpaperDb();
  return new Promise((resolve, reject) => {
    const request = db.transaction(STORE, 'readonly').objectStore(STORE).get('custom');
    request.onsuccess = () => { db.close(); resolve(request.result as Blob | undefined); };
    request.onerror = () => { db.close(); reject(request.error); };
  });
};

let wallpaperUrl: string | undefined;
const setWallpaperSource = async (img: HTMLImageElement) => {
  if (wallpaperUrl) URL.revokeObjectURL(wallpaperUrl);
  wallpaperUrl = undefined;
  try {
    const blob = await wallpaperBlob();
    if (blob) {
      wallpaperUrl = URL.createObjectURL(blob);
      img.src = wallpaperUrl;
      return;
    }
  } catch (error) {
    console.warn('[FINTRA] Wallpaper lokal tidak dapat dibaca:', error);
  }
  img.src = document.documentElement.getAttribute('data-time') === 'night' ? './night.jpg' : './day.jpg';
};

export async function setCustomWallpaper(file: File) {
  if (!file.type.startsWith('image/')) throw new Error('Pilih file gambar yang valid.');
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1920 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Perangkat tidak dapat memproses gambar ini.');
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(result => result ? resolve(result) : reject(new Error('Gagal memproses wallpaper.')), 'image/jpeg', 0.84);
  });
  const db = await openWallpaperDb();
  await new Promise<void>((resolve, reject) => {
    const request = db.transaction(STORE, 'readwrite').objectStore(STORE).put(blob, 'custom');
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
  db.close();
  localStorage.setItem('wallpaper-mode', 'custom');
  applyWallpaper(true);
}

export async function clearCustomWallpaper() {
  const db = await openWallpaperDb();
  await new Promise<void>((resolve, reject) => {
    const request = db.transaction(STORE, 'readwrite').objectStore(STORE).delete('custom');
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
  db.close();
  localStorage.setItem('wallpaper-mode', 'default');
  applyWallpaper(true);
}

export function applyWallpaper(on: boolean) {
  localStorage.setItem('wp', on ? '1' : '0');
  if (!on) {
    if (wallpaperUrl) { URL.revokeObjectURL(wallpaperUrl); wallpaperUrl = undefined; }
    document.querySelector('.wpbg')?.remove();
    document.body.classList.remove('wp');
    document.documentElement.classList.remove('wp');
    return;
  }
  let img = document.querySelector('.wpbg') as HTMLImageElement | null;
  if (!img) {
    img = document.createElement('img');
    img.className = 'wpbg';
    img.alt = '';
    img.setAttribute('aria-hidden', 'true');
    document.body.appendChild(img);
  }
  document.body.classList.add('wp');
  document.documentElement.classList.add('wp');
  void setWallpaperSource(img);
}

export const wallOn = () => localStorage.getItem('wp') !== '0';
export const setTimeOfDay = (night: boolean) => {
  document.documentElement.setAttribute('data-time', night ? 'night' : 'day');
  const img = document.querySelector('.wpbg') as HTMLImageElement | null;
  if (img) void setWallpaperSource(img);
};

export const useTheme = (): ThemeId => {
  const [theme, setCurrentTheme] = useState<ThemeId>(getTheme());
  useEffect(() => {
    const handler = (event: Event) => setCurrentTheme((event as CustomEvent<ThemeId>).detail);
    window.addEventListener('themechange', handler);
    return () => window.removeEventListener('themechange', handler);
  }, []);
  return theme;
};

document.documentElement.setAttribute('data-theme', getTheme());
