import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, Person, getKv, setKv } from '../db';
import { today } from '../util';

export default function Family() {
  const all = useLiveQuery(() => db.people.orderBy('name').toArray(), []) || [];
  const me = useLiveQuery(() => getKv('meId', 0), []) || 0;
  const [id, setId] = useState(0);
  const [q, setQ] = useState('');
  const [name, setName] = useState('');
  const p = all.find(x => x.id === id);
  const get = (i?: number) => all.find(x => x.id === i);
  const kids = (i: number) => all.filter(x => x.fatherId === i || x.motherId === i);
  const spouses = (i: number) => all.filter(x => get(i)?.spouseIds.includes(x.id!));
  const blank = (n: string): Person => ({ name: n, nick: '', gender: 'L', spouseIds: [] });
  const save = (c: Partial<Person>) => db.people.update(id, c);

  const add = async (kind: 'self' | 'child' | 'spouse') => {
    const n = name.trim();
    if (!n) return;
    if (kind === 'self') setId(await db.people.add(blank(n)));
    else if (p && kind === 'child') {
      const sp = spouses(id).length === 1 ? spouses(id)[0].id : undefined;
      await db.people.add({ ...blank(n), ...(p.gender === 'L' ? { fatherId: id, motherId: sp } : { motherId: id, fatherId: sp }) });
    } else if (p) {
      const old = all.find(x => x.id !== id && x.name.toLowerCase() === n.toLowerCase());
      const sid = old && window.confirm(`Pakai data "${old.name}" yang sudah ada?`) ? old.id! : await db.people.add({ ...blank(n), gender: p.gender === 'L' ? 'P' : 'L' });
      const s = (await db.people.get(sid))!;
      await db.people.update(sid, { spouseIds: [...new Set([...s.spouseIds, id])] });
      await save({ spouseIds: [...new Set([...p.spouseIds, sid])] });
    }
    setName('');
  };

  const remove = async () => {
    if (!p || !window.confirm(`Hapus ${p.name}?`)) return;
    await db.transaction('rw', db.people, async () => {
      await db.people.toCollection().modify(x => {
        if (x.fatherId === id) delete x.fatherId;
        if (x.motherId === id) delete x.motherId;
        x.spouseIds = x.spouseIds.filter(s => s !== id);
      });
      await db.people.delete(id);
    });
    setId(0);
  };

  // jalur terpendek dari "saya" ke orang yang dibuka
  const path = () => {
    const seen = new Set([me]);
    const queue: [number, string][] = [[me, 'Saya']];
    for (const [i, text] of queue) {
      if (i === id) return text;
      const a = get(i);
      if (!a) continue;
      const next: [Person | undefined, string][] = [[get(a.fatherId), 'ayah'], [get(a.motherId), 'ibu'],
        ...kids(i).map(k => [k, 'anak'] as [Person, string]), ...spouses(i).map(s => [s, 'pasangan'] as [Person, string])];
      for (const [n, rel] of next) if (n && !seen.has(n.id!)) { seen.add(n.id!); queue.push([n.id!, `${text} › ${rel}: ${n.name}`]); }
    }
    return '';
  };

  // keturunan tidak boleh dipilih jadi orang tua
  const below = new Set([id]);
  for (const i of below) kids(i).forEach(k => below.add(k.id!));

  const list = (items: (Person | undefined)[], label = '') => items.map(x => x && (
    <button className="item" key={label + x.id} onClick={() => { setId(x.id!); setName(''); }}>
      <b>{x.nick || x.name}</b><span className="mute">{label || (x.nick ? x.name : '')}</span>
    </button>
  ));

  if (!p) {
    const found = all.filter(x => `${x.name} ${x.nick}`.toLowerCase().includes(q.toLowerCase()));
    return (<>
      <header className="top"><h1>Keluarga</h1><span className="mute">{all.length} orang</span></header>
      <section className="card">
        <input value={q} onChange={e => setQ(e.target.value)} placeholder="Cari nama atau panggilan" />
        {list(found)}
        {!found.length && <p className="mute">{q ? 'Tidak ketemu.' : 'Mulai dari nama lu sendiri di bawah.'}</p>}
      </section>
      <section className="card form">
        <input value={name} onChange={e => setName(e.target.value)} placeholder="Nama orang baru" />
        <button className="btn" onClick={() => add('self')}>Tambah orang</button>
      </section>
    </>);
  }

  return (<>
    <header className="top"><h1>{p.nick || p.name}</h1><button className="btn alt" onClick={() => setId(0)}>Kembali</button></header>
    {me > 0 && me !== id && <section className="card"><p>{path() || 'Belum tersambung ke lu.'}</p></section>}
    <section className="card form">
      <input key={'n' + id} defaultValue={p.name} aria-label="Nama" onBlur={e => e.target.value.trim() && save({ name: e.target.value.trim() })} />
      <input key={'k' + id} defaultValue={p.nick} placeholder="Panggilan" onBlur={e => save({ nick: e.target.value.trim() })} />
      <select value={p.gender} onChange={e => save({ gender: e.target.value as 'L' | 'P' })}><option value="L">Laki-laki</option><option value="P">Perempuan</option></select>
      {(['fatherId', 'motherId'] as const).map(k => (
        <select key={k} value={p[k] || ''} onChange={e => save({ [k]: +e.target.value || undefined })}>
          <option value="">{k === 'fatherId' ? 'Ayah belum diisi' : 'Ibu belum diisi'}</option>
          {all.filter(x => !below.has(x.id!) && x.gender === (k === 'fatherId' ? 'L' : 'P')).map(x => <option key={x.id} value={x.id}>{x.name}</option>)}
        </select>
      ))}
    </section>
    <section className="card">
      <h2>Keluarga dekat</h2>
      {list([get(p.fatherId)], 'Ayah')}{list([get(p.motherId)], 'Ibu')}{list(spouses(id), 'Pasangan')}{list(kids(id), 'Anak')}
    </section>
    {spouses(id).length > 0 && (
      <section className="card form">
        <h2 style={{ margin: '0 0 6px' }}>Putus pasangan</h2>
        <div className="tag">Hapus hubungan pasangan saja — data orangnya tetap ada.</div>
        {spouses(id).map(s => (
          <button className="btn alt" key={s.id} onClick={async () => {
            if (!window.confirm(`Putus hubungan pasangan dgn ${s.name}?`)) return;
            await db.people.update(s.id!, { spouseIds: s.spouseIds.filter(x => x !== id) });
            await save({ spouseIds: p.spouseIds.filter(x => x !== s.id) });
          }}>Putus dgn {s.nick || s.name}</button>
        ))}
      </section>
    )}
    <section className="card form">
      <input value={name} onChange={e => setName(e.target.value)} placeholder="Nama anak atau pasangan" />
      <button className="btn" onClick={() => add('child')}>Tambah anak</button>
      <button className="btn alt" onClick={() => add('spouse')}>Tambah pasangan</button>
    </section>
    <section className="card form">
      <button className="btn alt" onClick={async () => { await db.tasks.add({ title: `Hubungi ${p.nick || p.name}`, date: today(), time: '', priority: 2, repeat: 'none', done: false, doneOn: [] }); window.alert('Tugas ditambahkan ke To Do hari ini.'); }}>Buat tugas hubungi</button>
      {me !== id && <button className="btn alt" onClick={() => setKv('meId', id)}>Ini saya</button>}
      <button className="link" onClick={remove}>Hapus orang ini</button>
    </section>
  </>);
}
