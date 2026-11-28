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

// The PKM-KC 2027 plan. Dates are estimates taken from the PKM 2026 cycle until the 2027 guide is out.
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

const row = r => ({ id: Number(r.id), owner: r.owner, title: r.title, date: r.date, time: r.time, note: r.note, confirmed: Number(r.confirmed), done: Number(r.done) });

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
 // Fills the PKM-KC 2027 plan for the signed-in profile, only while that profile has no milestones yet.
 router.post('/template', async (req, res) => {
  if (req.body?.name !== 'pkm-kc-2027') bad('Template tidak dikenal.');
  const count = await db.prepare('SELECT COUNT(*) AS n FROM roadmap_items WHERE owner=?').get(req.user);
  if (Number(count.n)) bad('Rencana sudah ada. Hapus agenda lama dulu kalau mau mulai ulang.', 409);
  for (const m of PKM_KC_2027) await db.prepare('INSERT INTO roadmap_items(owner,title,date,time,note,confirmed,done) VALUES(?,?,?,?,?,?,?)').run(req.user, m.title, m.date, m.time, m.note, m.confirmed, m.done);
  res.status(201).json({ added: PKM_KC_2027.length });
 });
 router.put('/:id', async (req, res) => {
  const found = await mine(req);
  const m = validateMilestone({ ...row(found), ...req.body });
  await db.prepare('UPDATE roadmap_items SET title=?,date=?,time=?,note=?,confirmed=?,done=? WHERE id=?').run(m.title, m.date, m.time, m.note, m.confirmed, m.done, req.params.id);
  res.json({ ok: true });
 });
 router.delete('/:id', async (req, res) => { await mine(req); await db.prepare('DELETE FROM roadmap_items WHERE id=?').run(req.params.id); res.json({ ok: true }); });
 app.use('/api/roadmap', router);
}
