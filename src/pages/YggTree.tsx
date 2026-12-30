import { useEffect, useRef } from 'react';
import { Person } from '../db';

type Node = { p: Person; x: number; y: number; from?: [number, number] };

export default function YggTree({ all, focus, onPick }: { all: Person[]; focus: Person; onPick: (id: number) => void }) {
  const get = (i?: number) => all.find(x => x.id === i);
  const kids = (i: number) => all.filter(x => x.fatherId === i || x.motherId === i);
  const parents = (p: Person) => [get(p.fatherId), get(p.motherId)].filter(Boolean) as Person[];
  const children = kids(focus.id!);
  const grand = [...new Set(children.flatMap(c => kids(c.id!)))];
  const spouses = focus.spouseIds.map(get).filter(Boolean) as Person[];

  // lebar mengikuti baris terpadat; bisa digeser ke samping
  const W = Math.max(360, children.length * 66, grand.length * 58, spouses.length * 140 + 100);
  const mid = W / 2;
  const at = (i: number, n: number, span = W) => mid - span / 2 + (span / n) * (i + 0.5);

  const nodes: Node[] = [{ p: focus, x: mid, y: 290 }];
  spouses.forEach((p, i) => nodes.push({ p, x: mid + 70 * (Math.floor(i / 2) + 1) * (i % 2 ? -1 : 1), y: 290, from: [mid, 290] }));
  const pos = new Map<number, [number, number]>();
  children.forEach((p, i) => {
    const x = at(i, children.length), y = 170 + (i % 2) * 22;
    pos.set(p.id!, [x, y]); nodes.push({ p, x, y, from: [mid, 260] });
  });
  grand.forEach((p, i) => nodes.push({ p, x: at(i, grand.length), y: 55 + (i % 2) * 30, from: pos.get(p.fatherId!) || pos.get(p.motherId!) }));
  parents(focus).forEach((p, i, a) => {
    const x = at(i, a.length, 240), y = 420;
    nodes.push({ p, x, y, from: [mid, 320] });
    parents(p).forEach((g, j) => nodes.push({ p: g, x: x + (j ? 42 : -42), y: 505, from: [x, y] }));
  });

  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { const b = box.current!; b.scrollLeft = (b.scrollWidth - b.clientWidth) / 2; }, [focus.id, W]);

  return (
    <div ref={box} style={{ overflowX: 'auto', borderRadius: 14, background: 'radial-gradient(circle at 50% 35%,#12413f,#04101a 70%)' }}>
      <svg width={W} height={555} style={{ display: 'block', margin: '0 auto' }}>
        {/* tajuk, batang, dan tiga akar */}
        <g fill="#2f8f6a" opacity=".16">{[-105, -40, 35, 105].map((dx, i) => <circle key={i} cx={mid + dx} cy={110 + (i % 3) * 22} r={78} />)}</g>
        <path fill="#6b4a2b" d={`M${mid - 14} 180 Q${mid - 8} 300 ${mid - 34} 380 L${mid + 34} 380 Q${mid + 8} 300 ${mid + 14} 180Z`} />
        <path fill="none" stroke="#6b4a2b" strokeWidth="9" strokeLinecap="round" d={`M${mid - 20} 370Q${mid - 90} 390 ${mid - 150} 535M${mid} 375V540M${mid + 20} 370Q${mid + 90} 390 ${mid + 150} 535`} />
        {nodes.map((n, i) => n.from && <path key={'b' + i} fill="none" stroke="#b58a52" strokeWidth={n.y < 200 ? 3 : 4} strokeLinecap="round" d={`M${n.from[0]} ${n.from[1]}C${n.from[0]} ${(n.from[1] + n.y) / 2} ${n.x} ${(n.from[1] + n.y) / 2} ${n.x} ${n.y}`} />)}
        {nodes.map((n, i) => (
          <g key={i} role="button" style={{ cursor: 'pointer' }} onClick={() => onPick(n.p.id!)}>
            <circle cx={n.x} cy={n.y} r={n.p.id === focus.id ? 26 : 19} fill="#07202a" stroke={n.p.id === focus.id ? '#ffd76a' : n.p.gender === 'L' ? '#5eeaff' : '#ff9ecb'} strokeWidth="2.5" style={{ filter: 'drop-shadow(0 0 5px currentColor)', color: '#5eeaff' }} />
            <text x={n.x} y={n.y + 5} textAnchor="middle" fill="#fff" fontSize="14">{n.p.name[0].toUpperCase()}</text>
            <text x={n.x} y={n.y + (n.p.id === focus.id ? 40 : 32)} textAnchor="middle" fill="#eafff6" fontSize="11" stroke="#04101a" strokeWidth="3" paintOrder="stroke">{(n.p.nick || n.p.name.split(' ')[0]).slice(0, 10)}</text>
          </g>
        ))}
      </svg>
    </div>
  );
}
