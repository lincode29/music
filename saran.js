(() => {
  const PRESET = ['Bahagia','Sedih','Tenang','Semangat','Santai','Romantis','Motivasi','Fokus Belajar','Kenangan','Religi','Lainnya'];
  const $ = id => document.getElementById(id);
  const el = (tag, props = {}, ...anak) => { const e = Object.assign(document.createElement(tag), props); e.append(...anak); return e; };
  const tombol = (teks, onclick) => el('button', { type: 'button', textContent: teks, onclick });
  const rapi = s => (s || '').trim().replace(/\s+/g, ' ').toLowerCase().replace(/(^|[^\p{L}\p{N}])(\p{L})/gu, (m, a, b) => a + b.toUpperCase());
  const acak = () => crypto.randomUUID();
  let kunci = '';
  try { kunci = localStorage.getItem('hlh_kunci') || ''; } catch {}
  function simpanKunci(k) { kunci = k; try { localStorage.setItem('hlh_kunci', k); } catch {} $('srKode').value = k; }
  async function rpc(nama, body) {
    const { url, key, siap } = window.HLH_DB;
    if (siap === false) throw new Error('belum diatur');
    const r = await fetch(url + '/rest/v1/rpc/' + nama, { method: 'POST', headers: { apikey: key, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (!r.ok) throw new Error(r.status);
    return r.json();
  }
  function kolom(o) {
    const input = (k, label, ph, max) => el('input', { value: o[k] || '', placeholder: ph, maxLength: max, ariaLabel: label, oninput: e => o[k] = e.target.value });
    const pilih = el('select', { ariaLabel: 'Kategori Lagu', onchange: e => o.preset = e.target.value },
      new Option('Pilih kategori lagu...', ''), ...PRESET.map(p => new Option(p)));
    pilih.value = o.preset || '';
    return [input('judul', 'Judul Lagu (wajib)', 'Masukkan judul lagu...', 150),
      input('penyanyi', 'Nama Penyanyi (wajib)', 'Masukkan nama penyanyi...', 150),
      input('link', 'Link Lagu', 'Tempelkan link Spotify atau YouTube (opsional).', 500),
      iinput('keterangan', 'Ket. Tambah (+) atau Hapus (-) musik', 'Ket. Tambah (+) atau Hapus (-) musik', 150),
      pilih, input('bebas', 'Kategori bebas', 'Atau tulis kategori sendiri (opsional)', 40)];
  }
  const data = o => ({ judul: (o.judul || '').trim(), penyanyi: (o.penyanyi || '').trim(), link: (o.link || '').trim(), keterangan: (o.keterangan || '').trim(), kategori: rapi(o.bebas || o.preset) });
  const salah = d => !d.judul || !d.penyanyi ? 'Judul Lagu dan Nama Penyanyi wajib diisi.' :
    d.link && !/^https?:\/\/\S+$/i.test(d.link) ? 'Link lagu harus diawali http:// atau https://.' : '';

  let draf = [{}], batch = null, sibuk = false;
  function tampilDraf() {
    $('srDraf').replaceChildren(...draf.map((o, i) => {
      const h = tombol('🗑 Hapus', () => { draf.splice(i, 1); tampilDraf(); });
      return el('fieldset', {}, el('legend', { textContent: 'Lagu ' + (i + 1) }), ...kolom(o), h);
    }));
  }
  async function kirim() {
    if (sibuk) return;
    const lagu = draf.map(data), status = $('srStatus');
    const i = lagu.findIndex(salah);
    if (!lagu.length) return status.textContent = 'Daftar masih kosong. Tambahkan minimal satu lagu.';
    if (i >= 0) return status.textContent = 'Lagu ' + (i + 1) + ': ' + salah(lagu[i]);
    // ID kiriman sama dipakai saat coba ulang dengan isi yang sama, jadi tidak tersimpan dua kali
    const isi = JSON.stringify([lagu, $('srNama').value]);
    if (batch?.isi !== isi) batch = { isi, id: acak() };
    sibuk = true; $('srKirim').disabled = $('srForm').inert = true; status.textContent = 'Mengirim...';
    try {
      if (!await rpc('kirim_lagu', { p_token: kunci, p_batch: batch.id, p_nama: $('srNama').value, p_lagu: lagu })) throw 0;
      draf = [{}]; batch = null; tampilDraf(); $('srForm').hidden = true; $('srLagi').hidden = false;
      status.textContent = 'Terima kasih! Saran lagu kamu berhasil dikirim. Kami akan mempertimbangkannya untuk ditambahkan ke Music Corner.';
      muat();
    } catch { status.textContent = 'Saran belum terkirim. Cek koneksi lalu coba lagi; isianmu tetap ada.'; }
    sibuk = false; $('srKirim').disabled = $('srForm').inert = false;
  }

  let milik = [], edit = null;
  async function muat() {
    try { milik = await rpc('lagu_saya', { p_token: kunci }); $('srInfo').textContent = milik.length ? '' : 'Belum ada saran aktif.'; tampilMilik(); }
    catch { $('srInfo').textContent = window.HLH_DB.siap === false ? 'Saran lagu belum aktif: pemilik website belum mengisi config.js.' : 'Daftar saranmu belum bisa dimuat. Cek koneksi internet.'; }
  }
  function tampilMilik() {
    const grup = Map.groupBy ? Map.groupBy(milik, s => s.kategori || 'Tanpa kategori') :
      milik.reduce((m, s) => m.set(s.kategori || 'Tanpa kategori', [...(m.get(s.kategori || 'Tanpa kategori') || []), s]), new Map());
    $('srMilik').replaceChildren(...[...grup].flatMap(([k, list]) => [el('h3', { textContent: k }), ...list.map(kartu)]));
  }
  function kartu(s) {
    if (edit?.id === s.id) {
      const o = edit.o, pesan = el('p', { role: 'status' });
      const simpan = tombol('Simpan Perubahan', async () => {
        const d = data(o); if (salah(d)) return pesan.textContent = salah(d);
        simpan.disabled = true;
        try { if (!await rpc('ubah_lagu', { p_token: kunci, p_id: s.id, p_lagu: d })) throw 0; edit = null; await muat(); }
        catch { pesan.textContent = 'Perubahan belum tersimpan. Coba lagi.'; simpan.disabled = false; }
      });
      return el('fieldset', {}, ...kolom(o), simpan, tombol('Batal', () => { edit = null; tampilMilik(); }), pesan);
    }
    const link = s.link ? el('a', { href: s.link, target: '_blank', rel: 'noopener', textContent: 'Buka link' }) : '';
    return el('article', {}, el('strong', { textContent: s.judul }), el('div', { textContent: s.penyanyi + (s. ? ' · ' + s.keterangan : '') }), link, el('div', {},
      tombol('Edit', () => { const p = PRESET.includes(s.kategori); edit = { id: s.id, o: { ...s, preset: p ? s.kategori : '', bebas: p ? '' : s.kategori } }; tampilMilik(); }),
      tombol('Hapus', () => { $('srYa').onclick = () => hapus(s.id); $('srTanya').showModal(); })));
  }
  async function hapus(id) {
    $('srTanya').close();
    try {
      if (!await rpc('hapus_lagu', { p_token: kunci, p_id: id })) throw 0;
      $('srInfo2').textContent = 'Lagu berhasil dihapus dari daftar saran.'; muat();
    } catch { $('srInfo2').textContent = 'Maaf, lagu belum berhasil dihapus. Silakan coba kembali.'; }
  }
  simpanKunci(kunci || acak() + acak());
  $('srTambah').onclick = () => { if (draf.length < 20) { draf.push({}); tampilDraf(); } };
  $('srKirim').onclick = kirim;
  $('srLagi').onclick = () => { $('srForm').hidden = false; $('srLagi').hidden = true; $('srStatus').textContent = ''; };
  $('srTidak').onclick = () => $('srTanya').close();
  $('srPakai').onclick = () => { const k = $('srKodeBaru').value.trim(); if (k.length < 32) return $('srInfo2').textContent = 'Kode tidak valid. Tempel seluruh kode dari perangkat lain.'; simpanKunci(k); $('srInfo2').textContent = 'Kode dipakai.'; edit = null; milik = []; tampilMilik(); muat(); };
  tampilDraf(); muat();
})();
