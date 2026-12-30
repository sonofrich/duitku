import { TrendingUp, Sparkles, StickyNote, Settings } from 'lucide-react';

// Fitur baru: tambah satu baris di sini + satu cabang render di App.tsx
export const MENU = [
  ['dca', 'Investasi', TrendingUp], ['notes', 'Catatan', StickyNote],
  ['ai', 'Asisten AI', Sparkles], ['setelan', 'Setelan', Settings],
] as const;

export default function Menu({ go }: { go: (t: string) => void }) {
  return (<>
    <header className="top"><h1>Menu</h1></header>
    <section className="card">{MENU.map(([k, label, Icon]) => (
      <button className="item" key={k} onClick={() => go(k)}><b><Icon size={18} /> {label}</b></button>
    ))}</section>
  </>);
}
