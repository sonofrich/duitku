import { useEffect, useRef } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';
import { useSky, useClock } from '../sky';
import { today } from '../util';
import { occurs, isDone } from './Todo';
import './hud.css';

const ACTS: [string, RegExp, string][] = [
  ['berdoa', /doa|sholat|solat|salat|ibadah|misa|gereja|ngaji/i, 'Waktu berdoa'],
  ['makan', /makan|sarapan|minum|masak/i, 'Waktu makan'],
  ['belajar', /belajar|kuliah|tugas|baca|makalah|ujian/i, 'Mode belajar'],
  ['olahraga', /olahraga|lari|gym|push ?up|latihan fisik/i, 'Mode latihan'],
  ['tidur', /tidur|istirahat/i, 'Mode istirahat'],
];

export default function Hud({ go }: { go: (t: string) => void }) {
  const sky = useSky();
  const now = useClock(sky && sky.tzOffset ? sky.tzOffset : undefined);
  const tasks = useLiveQuery(() => db.tasks.toArray(), []) || [];
  const d = today(), hm = now.toTimeString().slice(0, 5), h = now.getHours();
  const open = tasks.filter(t => occurs(t, d) && !isDone(t, d)).sort((a, b) => a.time.localeCompare(b.time));
  // tugas yang jamnya sudah lewat paling akhir; kalau belum ada, tugas berikutnya
  const task = [...open].reverse().find(t => t.time && t.time <= hm) || open[0];
  const act = task ? ACTS.find(a => a[1].test(task.title)) : h >= 22 || h < 5 ? ACTS[4] : undefined;
  const c = sky?.wmo ?? -1;
  const wx = c >= 95 ? 'badai' : (c >= 51 && c <= 67) || (c >= 80 && c <= 82) ? 'hujan' : c === 45 || c === 48 ? 'kabut'
    : c >= 0 && c <= 2 && sky!.temp >= 31 ? 'panas' : c >= 2 ? 'berawan' : 'cerah';
  const time = h < 5 || h >= 19 ? 'malam' : h < 11 ? 'pagi' : h < 15 ? 'siang' : 'sore';
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = ref.current!, g = cv.getContext('2d')!;
    const W = (cv.width = 360), H = (cv.height = 560);
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const sky2 = { pagi: ['#1b3a5c', '#d98e5a'], siang: ['#0b4f7c', '#4fb3d9'], sore: ['#2a1f55', '#d9603f'], malam: ['#02040c', '#0b1b33'] }[time];
    const dots = Array.from({ length: 90 }, () => ({ x: Math.random() * W, y: Math.random() * H, s: Math.random() }));
    let raf = 0, last = 0;
    const draw = (t: number) => {
      if (!still) raf = requestAnimationFrame(draw);
      if (t && t - last < 33) return; // 30 fps, hemat baterai
      last = t;
      const bg = g.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, sky2[0]); bg.addColorStop(1, wx === 'badai' || wx === 'hujan' ? '#1c2533' : sky2[1]);
      g.fillStyle = bg; g.fillRect(0, 0, W, H);
      if (wx === 'cerah' || wx === 'panas') {
        if (time === 'malam') dots.forEach(p => { g.fillStyle = `rgba(255,255,255,${0.3 + 0.7 * Math.abs(Math.sin(t / 900 + p.s * 9))})`; g.fillRect(p.x, p.y * 0.6, 1.5, 1.5); });
        else {
          const r = (wx === 'panas' ? 110 : 75) + Math.sin(t / 600) * 8;
          const sun = g.createRadialGradient(290, 80, 8, 290, 80, r);
          sun.addColorStop(0, '#fff6c2'); sun.addColorStop(1, 'rgba(255,170,40,0)');
          g.fillStyle = sun; g.fillRect(0, 0, W, H);
        }
      }
      if (wx === 'berawan' || wx === 'kabut' || wx === 'hujan' || wx === 'badai') {
        g.fillStyle = wx === 'kabut' ? 'rgba(210,220,230,.14)' : 'rgba(150,165,190,.18)';
        for (let i = 0; i < 6; i++) { const x = ((t / (60 + i * 15) + i * 130) % (W + 240)) - 120; g.beginPath(); g.ellipse(x, 50 + i * (wx === 'kabut' ? 85 : 28), 110, 26, 0, 0, 7); g.fill(); }
      }
      if (wx === 'hujan' || wx === 'badai') {
        g.strokeStyle = 'rgba(170,215,255,.55)'; g.beginPath();
        dots.forEach(p => { const y = (p.y + t * (0.5 + p.s * 0.4)) % H; g.moveTo(p.x, y); g.lineTo(p.x - 3, y + 14); });
        g.stroke();
      }
      // kilat: jarang dan redup supaya tidak menyilaukan
      if (!still && wx === 'badai' && t % 6000 < 120) { g.fillStyle = 'rgba(220,235,255,.3)'; g.fillRect(0, 0, W, H); }
    };
    draw(0);
    return () => cancelAnimationFrame(raf);
  }, [time, wx]);

  const key = act?.[0] || 'siaga';
  return (
    <section className="hud">
      <canvas ref={ref} />
      <div className="hudTop">
        <div><div className="hudClock">{hm}</div><div>{now.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' })}</div></div>
        <div className="hudWx"><b>{c >= 0 ? `${Math.round(sky!.temp)}°C` : '--'}</b><div>{c >= 0 ? `${wx}, ${sky!.city}` : 'cuaca offline'}</div></div>
      </div>
      <svg className={'hero3 ' + key} viewBox="0 0 200 220" aria-label={act?.[2] || 'Siaga'}>
        <g className="rings"><circle cx="100" cy="110" r="96" /><circle cx="100" cy="110" r="84" /></g>
        <g className="body">
          <g className="head"><rect x="72" y="42" width="56" height="50" rx="22" /><path className="eye" d="M84 66h10M106 66h10" /></g>
          <path d="M70 160V120q0-22 30-22t30 22v40zM84 160v32M116 160v32" />
          <circle className="core" cx="100" cy="126" r="9" />
          <path className="arm l" d="M72 114L52 148" /><path className="arm r" d="M128 114L148 148" />
        </g>
        {key === 'belajar' && <path className="prop" d="M62 146l38 8 38-8v26l-38 8-38-8zM100 154v26" />}
        {key === 'makan' && <path className="prop" d="M70 158h60q-6 24-30 24t-30-24zM90 150q-6-8 0-16M110 150q-6-8 0-16" />}
        {key === 'berdoa' && <path className="prop" d="M76 26a24 7 0 1 0 48 0a24 7 0 1 0 -48 0M92 152l8-24 8 24z" />}
        {key === 'olahraga' && <path className="prop" d="M40 146h24M40 136v20M64 136v20M136 146h24M136 136v20M160 136v20" />}
        {key === 'tidur' && <text className="prop zz" x="134" y="50">Zzz</text>}
      </svg>
      <button className="hudTask" onClick={() => go('tugas')}>
        <b>{act?.[2] || 'Siaga'}</b>
        <span>{task ? `${task.time} ${task.title}` : 'Tidak ada tugas tersisa hari ini'}</span>
      </button>
    </section>
  );
}
