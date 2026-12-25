// Pakai di halaman mana pun: <form data-kirim="Nama Fitur"> dengan input ber-atribut name.
(() => {
  async function kirim(fitur, isi, nama) {
    const { url, key } = window.HLH_DB;
    const res = await fetch(url + '/rest/v1/kiriman', {
      method: 'POST',
      headers: { apikey: key, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify({ fitur, isi, nama: nama || null })
    });
    if (!res.ok) throw new Error('Gagal menyimpan (' + res.status + ')');
  }
  window.kirimKeAdmin = kirim;
  document.addEventListener('submit', async e => {
    const f = e.target.closest('form[data-kirim]');
    if (!f) return;
    e.preventDefault();
    const btn = f.querySelector('[type=submit]'), status = f.querySelector('[role=status]');
    const isi = {};
    for (const [k, v] of new FormData(f)) {
      const t = String(v).trim();
      if (t && k !== 'nama') isi[k] = k in isi ? isi[k] + ', ' + t : t;
    }
    if (!Object.keys(isi).length) { status.textContent = 'Isi dulu pesannya, ya.'; return; }
    btn.disabled = true; status.textContent = 'Mengirim...';
    try {
      await kirim(f.dataset.kirim, isi, f.elements.nama?.value.trim());
      f.reset(); status.textContent = 'Terkirim ♡';
    } catch {
      status.textContent = 'Belum terkirim. Cek koneksi lalu coba lagi; tulisanmu masih ada.';
    }
    btn.disabled = false;
  });
})();
