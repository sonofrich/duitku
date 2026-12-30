import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';
import { idr, today } from '../util';
import { applyWallpaper, setTimeOfDay, wallOn } from '../theme';
import { Ic, Deco } from '../icons';
import { occurs, isDone } from './Todo';

// Beranda simpel: HUD (jam+cuaca+karakter), 3 agenda, tombol Keluar/Masuk.
// Cuaca & jam hanya di HUD — tidak ada kartu cuaca dobel lagi.
const toMin = (time: string) => {
  const m = time.match(/(\d{1,2}):(\d{2})/);
  return m ? +m[1] * 60 + +m[2] : -1;
};

export default function Home({ go }: { go: (t: string) => void }) {
  const tasks = useLiveQuery(() => db.tasks.toArray(), []) || [];
  const dayTxs = useLiveQuery(() => db.txs.where('date').equals(today()).toArray(), []) || [];
  const [now, setNow] = useState(() => new Date());
  const skyDark = now.getHours() >= 18 || now.getHours() < 6;

  // Perbarui jam tanpa render berlebihan, dan sinkronkan wallpaper siang/malam.
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    if (wallOn()) applyWallpaper(true);
    setTimeOfDay(skyDark);
  }, [skyDark]);

  const d = today();
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const agenda = tasks
    .filter(t => occurs(t, d) && d >= t.date)
    .sort((a, b) => toMin(a.time) - toMin(b.time));
  const doneSet = (t: any) => t.done || (t.repeat !== 'none' && (t.doneOn || []).includes(d));
  const openAgenda = agenda.filter(t => !doneSet(t));
  const show = openAgenda.slice(0, 3);
  const doneCount = agenda.length - openAgenda.length;

  const inc = dayTxs.filter(t => t.type === 'in').reduce((s, t) => s + t.amount, 0);
  const out = dayTxs.filter(t => t.type === 'out').reduce((s, t) => s + t.amount, 0);

  const quick = (kind: 'in' | 'out') => {
    go('uang');
    setTimeout(() => window.dispatchEvent(new CustomEvent('duitku:newsheet', { detail: kind })), 350);
  };

  return (
    <>
      {/* Greeting + jam simpel — karakter Jarvis & layar animasi dihapus dari beranda */}
      <div className={'dashTop' + (skyDark ? ' night' : '')}>
        <div className="dashGreet">
          <div className="avatar"><Deco.avatar width={30} /><span className="crown"><Deco.crown width={16} /></span></div>
          <div>
            <b>{skyDark ? 'Selamat Malam' : 'Selamat Siang'}, Bos!</b>
            <div className="motto">{skyDark ? 'Istirahat yang cukup, besok lanjut lagi.' : 'Semangat jalani harinya!'}</div>
          </div>
        </div>
        <div className="clockBig">
          <b>{now.toTimeString().slice(0, 5)}</b>
        </div>
      </div>

      <div className="quickSum">
        <button className="qsItem" onClick={() => quick('out')} title="Catat pengeluaran">
          <span className="qsIco out"><Ic.up size={16} strokeWidth={2.6} /></span>
          <div className="qsTxt"><b className="neg">{idr(out)}</b><span>Keluar</span></div>
        </button>
        <button className="qsItem" onClick={() => quick('in')} title="Catat pemasukan">
          <span className="qsIco in"><Ic.down size={16} strokeWidth={2.6} /></span>
          <div className="qsTxt"><b className="pos">{idr(inc)}</b><span>Masuk</span></div>
        </button>
      </div>

      <section className="agendaCard">
        <div className="dashHead">
          <span className="starBadge blue"><Ic.calendar size={16} /></span>
          <div className="agTitle"><b>Agenda Hari Ini</b></div>
          <a className="dashLink" href="#" aria-label="Buka To Do" onClick={e => { e.preventDefault(); go('tugas'); }}><Ic.note size={17} /></a>
        </div>
        <div className="agList">
          {show.length === 0 && doneCount === 0 && (
            <div className="agRow empty"><span className="agIco">📝</span><div className="agTxt"><b>Tidak ada agenda</b><span>Tambah di To Do</span></div></div>
          )}
          {show.map(t => {
            const late = toMin(t.time) >= 0 && toMin(t.time) <= nowMin;
            const D = Deco.memo as any;
            return (
              <div className={'agRow ' + (late ? 'now' : 'next')} key={t.id} onClick={() => go('tugas')} style={{ cursor: 'pointer' }}>
                <span className={'adot' + (late ? ' live' : '')} />
                <span className="agIco"><D width={19} /></span>
                <div className="agTxt"><b>{t.title}</b><span>{t.time || 'Sepanjang hari'}</span></div>
              </div>
            );
          })}
          {doneCount > 0 && <div className="tag" style={{ padding: '4px 8px' }}>✓ {doneCount} agenda selesai hari ini</div>}
        </div>
      </section>
    </>
  );
}
