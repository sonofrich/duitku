import { TrendingUp, Sparkles, StickyNote, Settings, ArrowUpRight } from 'lucide-react';

export const MENU = [
  ['dca', 'Investasi', TrendingUp], ['notes', 'Catatan', StickyNote],
  ['ai', 'Asisten AI', Sparkles], ['setelan', 'Setelan', Settings],
] as const;

const DETAILS: Record<string, string> = {
  dca: 'Pantau aset dan rencana DCA',
  notes: 'Simpan ide dan catatan penting',
  ai: 'Tanya dan kelola aktivitas dengan AI',
  setelan: 'Atur tampilan, keamanan, dan data',
};

export default function Menu({ go }: { go: (t: string) => void }) {
  return (
    <>
      <header className="top menuTop">
        <div><span className="eyebrow">WORKSPACE</span><h1>Ruang kerja</h1><p>Akses semua alat personalmu dalam satu tempat.</p></div>
      </header>
      <section className="menuGrid">
        {MENU.map(([k, label, Icon]) => (
          <button className="menuTile" key={k} onClick={() => go(k)}>
            <span className="menuTileIcon"><Icon size={20} strokeWidth={1.9} /></span>
            <span className="menuTileCopy"><b>{label}</b><small>{DETAILS[k]}</small></span>
            <ArrowUpRight className="menuTileArrow" size={17} />
          </button>
        ))}
      </section>
    </>
  );
}
