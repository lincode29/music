(() => {
  const TAHAP = ['Baru','Dipertimbangkan','Ditambahkan','Ditolak'];
  let lagu = [], log = [], timer, urutan = 0;
  const pesan = t => { $('infoLagu').textContent = t; $('infoLagu').hidden = !t; };
  const waktu = t => t ? new Date(t).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }) : '-';
  const siapa = s => (s.pengirim || 'Tanpa nama') + ' (ID ' + String(s.pemilik || '-').slice(0, 8) + ')';
  const cocok = (s, q) => [s.judul, s.penyanyi, siapa(s)].join(' ').toLowerCase().includes(q.toLowerCase());
  const aksi = (teks, fn) => { const b = el('button', teks); b.onclick = fn; return b; };
  async function ubah(id, nilai) {
    pesan('Menyimpan...');
    document.querySelectorAll('#tabAktif article button, #tabAktif article select, #tabHapus article button').forEach(x => x.disabled = true);
    const { data, error } = await db.from('saran_lagu').update(nilai).eq('id', id).select();
    const ok = !error && data.length;
    // Gambar ulang dari data terakhir supaya pilihan yang gagal disimpan tidak terlihat tersimpan.
    if (!await muatLagu()) tampilLagu();
    pesan(ok ? 'Tersimpan.' : 'Perubahan gagal disimpan. Cek koneksi atau hak akses.');
  }
  function kartu(s, riwayat) {
    const a = el('article'), d = el('details'), dl = el('dl');
    d.dataset.id = s.id;
    d.append(el('summary', s.judul + ' - ' + s.penyanyi + (riwayat ? ' · ' + (s.status === 'deleted' ? 'Terhapus' : 'Dipulihkan') : ' · ' + s.tahap)), dl);
    for (const [k, v] of [['Link', s.link], ['Keterangan', s.album], ['Kategori', s.kategori], ['Pengirim', siapa(s)], ['Dikirim', waktu(s.dibuat)],
      ['Diubah', waktu(s.diubah)], ['Dihapus', waktu(s.dihapus)], ['Dihapus oleh', s.dihapus_oleh], ['Status', s.status], ['Status saran', s.tahap], ['ID lagu', s.id], ['ID kiriman', s.kiriman_id]]) {
      const dd = el('dd', v || '-');
      if (k === 'Link' && /^https?:\/\//i.test(v || '')) { const l = el('a', v); l.href = v; l.target = '_blank'; l.rel = 'noopener'; dd.replaceChildren(l); }
      dl.append(el('dt', k), dd);
    }
    if (riwayat) {
      dl.append(el('dt', 'Riwayat aktivitas'), ...log.filter(x => x.lagu_id === s.id).map(x => el('dd', waktu(x.waktu) + ': ' + x.aksi + ' oleh ' + x.oleh)));
      if (s.status === 'deleted') dl.append(aksi('Pulihkan', () => ubah(s.id, { status: 'aktif' })));
    } else {
      const p = el('select'); p.append(...TAHAP.map(t => new Option(t))); p.value = s.tahap; p.ariaLabel = 'Ubah status saran';
      p.onchange = () => ubah(s.id, { tahap: p.value });
      dl.append(p, aksi('Hapus', () => confirm('Pindahkan lagu ini ke Riwayat Penghapusan?') && ubah(s.id, { status: 'deleted' })));
    }
    a.append(d); return a;
  }
  function isi(box, nodes) {
    const buka = new Set([...box.querySelectorAll('details[open]')].map(d => d.dataset.id));
    box.replaceChildren(...(nodes.length ? nodes : [el('p', 'Tidak ada data.')]));
    box.querySelectorAll('details').forEach(d => d.open = buka.has(d.dataset.id));
  }
  function tampilLagu() {
    const aktif = lagu.filter(s => s.status === 'aktif'), kat = s => s.kategori || 'Tanpa kategori';
    const lama = $('aKat').value;
    $('aKat').replaceChildren(new Option('Semua kategori', ''), ...[...new Set(aktif.map(kat))].map(k => new Option(k)));
    $('aKat').value = lama; if ($('aKat').selectedIndex < 0) $('aKat').value = '';
    const rows = aktif.filter(s => cocok(s, $('aCari').value) && (!$('aKat').value || kat(s) === $('aKat').value) && (!$('aTahap').value || s.tahap === $('aTahap').value));
    isi($('aDaftar'), [...new Set(rows.map(kat))].flatMap(k => [el('h2', k), ...rows.filter(s => kat(s) === k).map(s => kartu(s))]));
    isi($('hDaftar'), lagu.filter(s => s.dihapus && cocok(s, $('hCari').value) && (!$('hTgl').value || hari(s.dihapus) === $('hTgl').value) && (!$('hStatus').value || s.status === $('hStatus').value))
      .sort((a, b) => b.dihapus.localeCompare(a.dihapus)).map(s => kartu(s, true)));
    $('jumlahLagu').textContent = 'Total saran aktif: ' + aktif.length + ' (' + TAHAP.map(t => t + ' ' + aktif.filter(s => s.tahap === t).length).join(', ') + ')';
    const n = aktif.filter(s => s.tahap === 'Baru').length;
    $('baruLagu').hidden = !n; $('baruLagu').textContent = n + ' saran lagu baru';
  }
  async function muatLagu() {
    const ke = ++urutan;
    const [a, b] = await Promise.all([db.from('saran_lagu').select('*').order('dibuat', { ascending: false }).limit(1000),
      db.from('riwayat_lagu').select('lagu_id,waktu,aksi,oleh').order('id', { ascending: false }).limit(1000)]);
    if (ke !== urutan) return true; // ada permintaan yang lebih baru
    if (a.error || b.error) { pesan('Gagal memuat saran lagu: ' + (a.error || b.error).message); return false; }
    if ($('infoLagu').textContent.startsWith('Gagal memuat')) pesan('');
    lagu = a.data; log = b.data; tampilLagu(); return true;
  }
  window.mulaiLagu = () => { muatLagu(); clearInterval(timer); timer = setInterval(() => {
    if (document.activeElement?.matches('article select')) return; // jangan tutup pilihan yang sedang dibuka
    muatLagu();
  }, 30000); };
  window.hentiLagu = () => { clearInterval(timer); urutan++; lagu = []; log = []; pesan(''); $('aDaftar').replaceChildren(); $('hDaftar').replaceChildren(); };
  $('aTahap').append(new Option('Semua status saran', ''), ...TAHAP.map(t => new Option(t)));
  for (const id of ['aCari','aKat','aTahap','hCari','hTgl','hStatus']) $(id).oninput = tampilLagu;
  document.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => {
    ['tabKiriman','tabAktif','tabHapus'].forEach(t => $(t).hidden = t !== b.dataset.tab);
    document.querySelectorAll('[data-tab]').forEach(x => x.classList.toggle('on', x === b));
  });
  $('muat').addEventListener('click', muatLagu);
  if (!$('dash').hidden) window.mulaiLagu();
})();
