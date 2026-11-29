// Road to PIMNAS: its own calendar tab next to "Jadwal kita". Milestones live in /api/roadmap.
(() => {
 const section = document.querySelector('#pimnas');
 if (!section) return;
 const q = s => section.querySelector(s);
 const esc = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
 const months = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
 const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date());
 const label = d => { const [y, m, day] = d.split('-').map(Number); return `${day} ${months[m - 1].slice(0, 3)} ${y}`; };
 const daysUntil = d => Math.round((Date.parse(d) - Date.parse(today())) / 864e5);
 let user = null, items = [], loaded = false;
 const NIRASAP_MARK = 'Finalisasi konsep NIRASAP untuk PKM-KC';
 let view = today().slice(0, 7); // YYYY-MM shown in the month grid
 const say = msg => (typeof toast === 'function' ? toast(msg) : alert(msg));

 async function call(path, method = 'GET', body) {
  const r = await fetch('/api/roadmap' + path, { method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw Error(data.error || 'Permintaan gagal.');
  return data;
 }
 async function load() {
  try { items = await call(''); loaded = true; render(); }
  catch (e) { q('#pimnas-list').innerHTML = `<p class="empty">${esc(e.message)}</p>`; }
 }

 function render() {
  const mine = items.filter(i => i.owner === user);
  // Offer the NIRASAP plan until it is in (it replaces the general plan's open milestones).
  q('#pimnas-start').hidden = !loaded || !user || mine.some(i => i.title === NIRASAP_MARK);
  q('#pimnas-start').textContent = mine.length ? 'Ganti ke rencana NIRASAP' : 'Isi rencana NIRASAP PKM-KC 2027';
  q('#pimnas-todos').hidden = !loaded || !mine.some(i => !i.done);
  const next = items.find(i => !i.done && i.date >= today());
  q('#pimnas-next').innerHTML = next
   ? `<span class="pimnas-count">${daysUntil(next.date) === 0 ? 'Hari ini' : `${daysUntil(next.date)} hari lagi`}</span><strong>${esc(next.title)}</strong><small>${label(next.date)}${next.confirmed ? '' : ' · perkiraan'}</small>`
   : `<strong>${items.length ? 'Semua agenda sudah lewat atau selesai ♡' : 'Belum ada agenda.'}</strong>`;
  const done = items.filter(i => i.done).length;
  q('#pimnas-progress').value = items.length ? Math.round(done / items.length * 100) : 0;
  q('#pimnas-progress-label').textContent = items.length ? `${done} dari ${items.length} selesai` : '';
  renderMonth();
  q('#pimnas-list').innerHTML = items.length ? items.map(card).join('') : '<p class="empty">Belum ada agenda. Isi rencana NIRASAP PKM-KC 2027 atau tambah agenda sendiri.</p>';
 }

 function renderMonth() {
  const [y, m] = view.split('-').map(Number);
  q('#pimnas-month').textContent = `${months[m - 1]} ${y}`;
  const first = new Date(Date.UTC(y, m - 1, 1)), count = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const lead = (first.getUTCDay() + 6) % 7; // weeks start on Monday
  const cells = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map(d => `<div class="pimnas-dow" aria-hidden="true">${d}</div>`);
  for (let i = 0; i < lead; i++) cells.push('<div class="pimnas-cell blank"></div>');
  for (let d = 1; d <= count; d++) {
   const date = `${view}-${String(d).padStart(2, '0')}`;
   const here = items.filter(i => i.date === date);
   cells.push(`<div class="pimnas-cell${date === today() ? ' today' : ''}${here.length ? ' has' : ''}"><span class="pimnas-day">${d}</span>${here.map(i => `<a href="#pimnas-item-${i.id}" class="pimnas-chip${i.done ? ' done' : ''}${i.owner === 'Cahya' ? ' cahya' : ''}" title="${esc(i.title)}">${esc(i.title)}</a>`).join('')}</div>`);
  }
  q('#pimnas-grid').innerHTML = cells.join('');
 }

 function card(i) {
  const own = i.owner === user, past = !i.done && i.date < today();
  return `<article class="task pimnas-item${i.done ? ' done' : ''}${past ? ' overdue' : ''}" id="pimnas-item-${i.id}">${own ? `<input type="checkbox" data-pimnas="done" data-id="${i.id}" ${i.done ? 'checked' : ''} aria-label="Tandai ${esc(i.title)} ${i.done ? 'belum selesai' : 'selesai'}">` : ''}<div class="task-main"><div class="task-title">${esc(i.title)}</div><div class="task-meta"><span>${label(i.date)}${i.time ? ` · ${i.time} WIB` : ''}</span><span class="badge ${i.confirmed ? 'pasti' : 'perkiraan'}">${i.confirmed ? 'Pasti' : 'Perkiraan'}</span><span class="who ${i.owner.toLowerCase()}">${i.owner}</span></div>${i.note ? `<p class="pimnas-note">${esc(i.note)}</p>` : ''}</div>${own ? `<div class="card-actions"><button class="text-button" data-pimnas="edit" data-id="${i.id}">Edit</button><button class="text-button" data-pimnas="delete" data-id="${i.id}">Hapus</button></div>` : ''}</article>`;
 }

 const dialog = document.querySelector('#pimnas-dialog'), form = document.querySelector('#pimnas-form');
 let editing = null;
 function open(item = {}) {
  editing = item.id || null;
  document.querySelector('#pimnas-form-title').textContent = editing ? 'Ubah agenda' : 'Agenda baru';
  form.elements.title.value = item.title || '';
  form.elements.date.value = item.date || today();
  form.elements.time.value = item.time || '';
  form.elements.note.value = item.note || '';
  form.elements.confirmed.checked = !!item.confirmed;
  document.querySelector('#pimnas-error').textContent = '';
  dialog.showModal();
 }
 form.addEventListener('submit', async e => {
  e.preventDefault();
  const f = form.elements, body = { title: f.title.value, date: f.date.value, time: f.time.value, note: f.note.value, confirmed: f.confirmed.checked ? 1 : 0 };
  try { await (editing ? call('/' + editing, 'PUT', body) : call('', 'POST', body)); dialog.close(); await load(); }
  catch (err) { document.querySelector('#pimnas-error').textContent = err.message; }
 });
 dialog.querySelectorAll('[data-pimnas-close]').forEach(b => b.addEventListener('click', () => dialog.close()));

 section.addEventListener('click', async e => {
  const b = e.target.closest('[data-pimnas]');
  if (!b) return;
  const item = items.find(i => i.id === Number(b.dataset.id));
  try {
   if (b.dataset.pimnas === 'edit') open(item);
   if (b.dataset.pimnas === 'delete' && confirm(`Hapus “${item.title}”?`)) { await call('/' + item.id, 'DELETE'); await load(); }
  } catch (err) { say(err.message); }
 });
 section.addEventListener('change', async e => {
  const b = e.target.closest('[data-pimnas="done"]');
  if (!b) return;
  try { await call('/' + b.dataset.id, 'PUT', { done: b.checked ? 1 : 0 }); await load(); } catch (err) { say(err.message); b.checked = !b.checked; }
 });
 q('#pimnas-add').addEventListener('click', () => open());
 q('#pimnas-todos').addEventListener('click', async () => {
  try { const r = await call('/todos', 'POST', {}); say(r.added ? `${r.added} agenda masuk To-do.` : 'Semua agenda sudah ada di To-do.'); }
  catch (err) { say(err.message); }
 });
 q('#pimnas-start').addEventListener('click', async () => {
  if (items.some(i => i.owner === user) && !confirm('Agenda rencana lama yang belum dicentang akan diganti dengan rencana NIRASAP. Agenda buatanmu sendiri dan yang sudah selesai tetap ada. Lanjut?')) return;
  try { const r = await call('/template', 'POST', { name: 'nirasap-pkm-kc-2027' }); say(`${r.added} agenda NIRASAP ditambahkan, ${r.todos} masuk To-do${r.todo ? ', plus pengingat aplikasi tim' : ''}.`); await load(); view = today().slice(0, 7); renderMonth(); }
  catch (err) { say(err.message); }
 });
 section.querySelectorAll('[data-pimnas-step]').forEach(b => b.addEventListener('click', () => {
  const [y, m] = view.split('-').map(Number), d = new Date(Date.UTC(y, m - 1 + Number(b.dataset.pimnasStep), 1));
  view = d.toISOString().slice(0, 7); renderMonth();
 }));
 q('#pimnas-this-month').addEventListener('click', () => { view = today().slice(0, 7); renderMonth(); });

 // Moreno's own plan: the tab only shows for the Moreno profile.
 const allowed = () => user === 'Moreno';
 const gate = () => {
  document.body.classList.toggle('pimnas-allowed', allowed());
  if (document.body.dataset.view === 'pimnas' && user && !allowed()) location.hash = '#calendar';
 };
 document.addEventListener('snoomy-session', e => { const was = user; user = e.detail?.user || null; gate(); if (allowed() && document.body.dataset.view === 'pimnas' && (!loaded || was !== user)) load(); });
 document.addEventListener('snoomy-route', e => { gate(); if (e.detail.page === 'pimnas' && allowed()) load(); });
})();
