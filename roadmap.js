import { Router } from 'express';

// "Road to PIMNAS": dated milestones on their own calendar tab. It is Moreno's own plan, so
// only the Moreno profile can see or change it; Cahya gets 403 and never sees the tab.
const allowed = ['Moreno'];
const bad = (message, status = 400) => { const e = Error(message); e.status = status; throw e; };
const text = (v, name, max, optional = false) => {
 if (typeof v !== 'string' || v.trim().length > max || (!optional && !v.trim())) bad(`${name} tidak valid (maksimal ${max} karakter).`);
 return v.trim();
};
const flag = (v, name) => { if (![0, 1, true, false].includes(v)) bad(`${name} tidak valid.`); return Number(v); };

export function validateMilestone(b = {}) {
 if (!b || typeof b !== 'object') bad('Data tidak valid.');
 const date = b.date;
 if (typeof date !== 'string' || !/^20\d{2}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0, 10) !== date) bad('Tanggal tidak valid.');
 const time = b.time ?? '';
 if (typeof time !== 'string' || (time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(time))) bad('Jam tidak valid.');
 return {
  title: text(b.title, 'Judul', 140),
  date, time,
  note: text(b.note ?? '', 'Catatan', 300, true),
  confirmed: flag(b.confirmed ?? 0, 'Status tanggal'),
  done: flag(b.done ?? 0, 'Status selesai'),
 };
}

// The first, general PKM-KC 2027 plan (28 Nov 2026). No longer seeded; kept so the NIRASAP plan can
// recognise and replace its untouched milestones.
export const PKM_KC_2027 = [
 ['2026-12-05', 'Pilih 2–3 ide PKM-KC', 'Pastikan tidak meniru produk yang sudah ada, kecuali prinsip atau fungsinya dimodifikasi.'],
 ['2026-12-12', 'Kunci tim 3–5 orang', 'Pastikan tidak ada anggota yang ikut PPK Ormawa atau P2MW di tahun yang sama.'],
 ['2026-12-18', 'Minta kesediaan dosen pendamping', 'Dosen harus punya NUPTK dan maksimal mendampingi 10 tim.'],
 ['2027-01-04', 'Cek pengumuman PKM 2027 Undip dan Belmawa', 'Ganti tanggal perkiraan di tab ini dengan tanggal resmi.'],
 ['2027-01-15', 'Draf proposal lengkap', ''],
 ['2027-01-29', 'Revisi dosen dan cek similarity', 'Similarity maksimal 25%.'],
 ['2027-02-12', 'Proposal final untuk seleksi internal Undip', ''],
 ['2027-03-01', 'Siap unggah proposal ke SIMBELMAWA', 'PKM 2026: unggah 9 Maret–9 April.'],
 ['2027-05-07', 'Pengumuman pendanaan PKM', 'PKM 2026: diumumkan Mei.'],
 ['2027-05-24', 'Mulai pelaksanaan, logbook, dan akun media sosial', 'PKM 2026: pelaksanaan 22 Mei–20 September.'],
 ['2027-09-01', 'Unggah laporan kemajuan', 'PKM 2026: 1–12 September.'],
 ['2027-09-14', 'PKP2 daring', 'PKM 2026: 14–19 September.'],
 ['2027-09-21', 'Unggah laporan akhir', 'PKM 2026: 21 September–3 Oktober.'],
 ['2027-10-12', 'Pengumuman peserta PIMNAS', 'PKM 2026: 12–13 Oktober.'],
 ['2027-11-02', 'PIMNAS', 'PIMNAS 2026: 2–7 November.'],
].map(([date, title, note]) => ({ date, time: '08:00', title, note, confirmed: 0, done: 0 }));

const asItems = list => list.map(([date, title, note]) => ({ date, time: '08:00', title, note, confirmed: 0, done: 0 }));

// The PKM-KC 2027 plan for NIRASAP (29 Nov 2026). Dates are estimates from the PKM 2026 cycle
// until the 2027 guide and Undip's internal dates are out.
export const NIRASAP_PKM_KC_2027 = asItems([
 ['2026-12-05', 'Finalisasi konsep NIRASAP untuk PKM-KC', 'Judul maks. 20 kata. Lingkup 3–4 bulan dan uji di lab; pilot Kalimantan jadi rencana lanjutan.'],
 ['2026-12-08', 'Cek aturan karya yang sudah ikut lomba lain (GSC) dan cek paten di PDKI', 'Tanya pengelola PKM Undip apakah NIRASAP boleh diajukan setelah ikut GSC.'],
 ['2026-12-12', 'Kunci tim NIRASAP 5 orang dari minimal 2 angkatan', 'Tim GSC ada 6 orang. Pastikan tidak ada yang ikut PKM lain, PPK Ormawa, atau P2MW di tahun yang sama.'],
 ['2026-12-18', 'Minta kesediaan dosen pendamping', 'Dosen harus punya NUPTK dan maksimal mendampingi 10 tim.'],
 ['2026-12-23', 'Isi harga BOM NIRASAP v5 dan susun anggaran Rp6–8 juta', 'Batas: bahan habis pakai maks. 60%, sewa/jasa 15%, transport 30%, lain-lain 15%.'],
 ['2027-01-04', 'Cek pengumuman PKM 2027 Undip dan Belmawa', 'Ganti tanggal perkiraan di tab ini dengan tanggal resmi.'],
 ['2027-01-15', 'Draf proposal NIRASAP lengkap', 'Isi inti maks. 10 halaman. Kebaruan: modifikasi paten wet scrubber P&G 2006 dengan saponin lerak.'],
 ['2027-01-29', 'Revisi dosen dan cek similarity', 'Similarity maksimal 25%.'],
 ['2027-02-12', 'Proposal final untuk seleksi internal Undip', ''],
 ['2027-03-01', 'Siap unggah proposal ke SIMBELMAWA', 'PKM 2026: unggah 9 Maret–9 April.'],
 ['2027-05-07', 'Pengumuman pendanaan PKM', 'PKM 2026: diumumkan Mei.'],
 ['2027-05-24', 'Mulai rakit prototipe NIRASAP, logbook, dan akun media sosial', 'PKM 2026: pelaksanaan 22 Mei–20 September.'],
 ['2027-07-19', 'Uji prototipe NIRASAP', 'Air saja (F0) vs larutan saponin F1–F3, celah 50/75/100 mm, 3 ulangan.'],
 ['2027-08-16', 'Rekam video konsep dan video prototipe', 'Luaran wajib PKM-KC selain prototipe dan laporan.'],
 ['2027-09-01', 'Unggah laporan kemajuan', 'PKM 2026: 1–12 September.'],
 ['2027-09-14', 'PKP2 daring', 'PKM 2026: 14–19 September.'],
 ['2027-09-21', 'Unggah laporan akhir', 'PKM 2026: 21 September–3 Oktober.'],
 ['2027-10-12', 'Pengumuman peserta PIMNAS', 'PKM 2026: 12–13 Oktober.'],
 ['2027-11-02', 'PIMNAS', 'PIMNAS 2026: 2–7 November.'],
]);

// Reminder on Moreno's to-do list. The team app itself is not built yet; this only reminds him of it.
export const NIRASAP_APP_TODO = { title: 'Rencanakan aplikasi tim PKM NIRASAP: absen rapat, rencana ke depan, ringkasan ide', deadline: '2026-12-12', assignee: 'Moreno', priority: 'Sedang' };


const row = r => ({ id: Number(r.id), owner: r.owner, title: r.title, date: r.date, time: r.time, note: r.note, confirmed: Number(r.confirmed), done: Number(r.done) });

// Puts each open milestone on the shared to-do list as one of Moreno's tasks, dated the same day, so it
// reaches the phone reminders the to-do list feeds. A milestone already there (same title) is skipped.
export const todoTitle = title => `PKM-KC: ${title}`;
async function copyToTodos(db, owner) {
 let added = 0;
 for (const m of await db.prepare('SELECT * FROM roadmap_items WHERE owner=? AND done=0 ORDER BY date,time,id').all(owner)) {
  const title = todoTitle(m.title);
  if (await db.prepare('SELECT id FROM tasks WHERE title=?').get(title)) continue;
  await db.prepare('INSERT INTO tasks(title,deadline,assignee,priority) VALUES(?,?,?,?)').run(title, m.date, owner, 'Sedang');
  added++;
 }
 return added;
}

export function mountRoadmap(app, db) {
 const router = Router();
 router.use((req, res, next) => { if (!allowed.includes(req.user)) bad('Road to PIMNAS hanya untuk Moreno.', 403); next(); });
 const mine = async (req) => {
  if (!/^[1-9]\d*$/.test(req.params.id)) bad('ID tidak valid.');
  const found = await db.prepare('SELECT * FROM roadmap_items WHERE id=?').get(req.params.id);
  if (!found) bad('Agenda tidak ditemukan.', 404);
  if (found.owner !== req.user) bad('Hanya pemilik yang bisa mengubah agenda ini.', 403);
  return found;
 };
 router.get('/', async (req, res) => res.json((await db.prepare('SELECT * FROM roadmap_items WHERE owner=? ORDER BY date,time,id').all(req.user)).map(row)));
 router.post('/', async (req, res) => {
  const m = validateMilestone(req.body);
  const r = await db.prepare('INSERT INTO roadmap_items(owner,title,date,time,note,confirmed,done) VALUES(?,?,?,?,?,?,?)').run(req.user, m.title, m.date, m.time, m.note, m.confirmed, m.done);
  res.status(201).json({ id: Number(r.lastInsertRowid) });
 });
 // Fills the NIRASAP PKM-KC 2027 plan for the signed-in profile. Milestones from the earlier general
 // plan (or an earlier NIRASAP fill) that are not ticked done are replaced; done ones and the user's
 // own milestones stay. Also puts one reminder about the team app on Moreno's to-do list, once.
 router.post('/template', async (req, res) => {
  if (!['nirasap-pkm-kc-2027', 'pkm-kc-2027'].includes(req.body?.name)) bad('Template tidak dikenal.');
  const plan = new Set([...PKM_KC_2027, ...NIRASAP_PKM_KC_2027].map(m => m.title));
  const done = new Set();
  let removed = 0;
  for (const r of await db.prepare('SELECT * FROM roadmap_items WHERE owner=?').all(req.user)) {
   if (!plan.has(r.title)) continue;
   if (Number(r.done)) { done.add(r.title); continue; }
   await db.prepare('DELETE FROM roadmap_items WHERE id=?').run(r.id); removed++;
  }
  let added = 0;
  for (const m of NIRASAP_PKM_KC_2027) {
   if (done.has(m.title)) continue;
   await db.prepare('INSERT INTO roadmap_items(owner,title,date,time,note,confirmed,done) VALUES(?,?,?,?,?,?,?)').run(req.user, m.title, m.date, m.time, m.note, m.confirmed, m.done);
   added++;
  }
  const t = NIRASAP_APP_TODO;
  const has = await db.prepare('SELECT id FROM tasks WHERE title=?').get(t.title);
  if (!has) await db.prepare('INSERT INTO tasks(title,deadline,assignee,priority) VALUES(?,?,?,?)').run(t.title, t.deadline, t.assignee, t.priority);
  const todos = await copyToTodos(db, req.user);
  res.status(201).json({ added, removed, todo: !has, todos });
 });
 // Copies the open milestones to the to-do list (for a plan that was filled before this existed).
 router.post('/todos', async (req, res) => res.status(201).json({ added: await copyToTodos(db, req.user) }));
 router.put('/:id', async (req, res) => {
  const found = await mine(req);
  const m = validateMilestone({ ...row(found), ...req.body });
  await db.prepare('UPDATE roadmap_items SET title=?,date=?,time=?,note=?,confirmed=?,done=? WHERE id=?').run(m.title, m.date, m.time, m.note, m.confirmed, m.done, req.params.id);
  res.json({ ok: true });
 });
 router.delete('/:id', async (req, res) => { await mine(req); await db.prepare('DELETE FROM roadmap_items WHERE id=?').run(req.params.id); res.json({ ok: true }); });
 app.use('/api/roadmap', router);
}
