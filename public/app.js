// JavaScript halaman (DOM dan fetch) ditulis di sini.
// Pakai path relatif untuk file di folder ini, misalnya src="app.js", bukan "/app.js".
// Petunjuk mentor di bawah menjelaskan APA yang dibuat. Hapus setiap TODO setelah bagiannya selesai.

// TODO (Sesi 4): saat tombol "Tampilkan" diklik, cek provinsi sudah dipilih; kalau belum, tampilkan pesan
// TODO (Sesi 4): kirim permintaan hanya saat tombol diklik, jangan setiap kali pilihan berubah atau diketik

// TODO (Sesi 6): isi pilihan provinsi dan bulan dari GET /api/referensi (di sandbox ada endpoint yang sama)
// TODO (Sesi 6): ambil data harga dengan fetch. Sementara pakai sandbox:
//   https://dasbor-pangan-sandbox.vercel.app/api/harga?komoditas=...&provinsi=...&periode=YYYY-MM:YYYY-MM
// TODO (Sesi 6): tampilkan "Memuat..." selama menunggu, lalu hapus setelah data datang
// TODO (Sesi 6): kalau server membalas error (misalnya 400), tampilkan pesan dari server
// TODO (Sesi 6): kalau fetch gagal (koneksi), tampilkan pesan error dan cara mencoba lagi

// TODO (Sesi 6): tampilkan tabel tiga komoditas: CV, persen perubahan, jumlah pasar sama, bulan terakhir data
// TODO (Sesi 6): tampilkan kalimat "paling bergejolak: ..." dari CV tertinggi; CV null = "tidak dapat dihitung"
// TODO (Sesi 6): kalau tidak ada data di periode itu, tampilkan pesan, jangan tabel kosong

// TODO (Sesi 7–8): daftar pantauan dari GET /api/pantauan; kalau kosong, tampilkan "belum ada ..."
// TODO (Sesi 7–8): form tambah (provinsi, komoditas, catatan tindak lanjut, status) -> POST /api/pantauan
// TODO (Sesi 7–8): tombol Ubah -> isi form, lalu PUT /api/pantauan/:id; tombol Hapus -> konfirmasi, lalu DELETE
// TODO (Sesi 7–8): tampilkan pesan error validasi dari server di dekat form
// TODO (Sesi 7–8): tampilkan teks dari pengguna dengan textContent, bukan innerHTML

// TODO (Sesi 8): ganti alamat sandbox ke API sendiri dengan path relatif, misalnya fetch('api/harga?...')

// ===== MULAI: CRUD pantauan (Fadhil) =====
const pantauanTbody = document.getElementById('pantauan-tbody');
const pantauanPesan = document.getElementById('pantauan-pesan');
const pantauanForm = document.getElementById('pantauan-form');
const pantauanId = document.getElementById('pantauan-id');
const pantauanTombolSimpan = document.getElementById('pantauan-simpan');
const pantauanTombolBatal = document.getElementById('pantauan-batal');
const FIELD_PANTAUAN = ['provinsi', 'komoditas', 'catatan', 'status'];

let daftarProvinsi = [];
let daftarKomoditas = [];
let daftarPantauan = [];

// Mencari label dari id, misalnya 'bali' -> 'BALI'. Kalau tidak ketemu, tampilkan id-nya.
function labelDari(daftar, id) {
  const ketemu = daftar.find((x) => x.id === id);
  return ketemu ? ketemu.label : id;
}

function tampilkanPesanPantauan(teks) {
  pantauanPesan.textContent = teks;
}

// Membuat satu baris tabel dari satu catatan.
function buatBarisPantauan(item) {
  const tr = document.createElement('tr');

  [
    labelDari(daftarProvinsi, item.provinsi),
    labelDari(daftarKomoditas, item.komoditas),
    item.catatan,
    item.status,
  ].forEach((isi) => {
    const td = document.createElement('td');
    td.textContent = isi;
    tr.appendChild(td);
  });

  const tdAksi = document.createElement('td');
  ['Ubah', 'Hapus'].forEach((label) => {
    const tombol = document.createElement('button');
    tombol.type = 'button';
    tombol.textContent = label;
    tombol.dataset.id = item.id;
    tombol.dataset.aksi = label.toLowerCase();
    tdAksi.appendChild(tombol);
  });
  tr.appendChild(tdAksi);

  return tr;
}

// Mengambil daftar dari server lalu menampilkannya.
async function muatDaftarPantauan() {
  tampilkanPesanPantauan('Memuat...');
  pantauanTbody.replaceChildren();

  try {
    const response = await fetch('api/pantauan');
    if (!response.ok) {
      throw new Error(`Server membalas status ${response.status}`);
    }
    const daftar = await response.json();
    daftarPantauan = daftar;

    if (daftar.length === 0) {
      tampilkanPesanPantauan('Belum ada catatan pantauan.');
      return;
    }

    daftar.forEach((item) => pantauanTbody.appendChild(buatBarisPantauan(item)));
    tampilkanPesanPantauan('');
  } catch (err) {
    console.error(err);
    tampilkanPesanPantauan('Gagal memuat catatan pantauan. Periksa koneksi, lalu muat ulang halaman.');
  }
}

// Mengisi dropdown dari daftar {id, label}.
function isiDropdown(idSelect, daftar) {
  const select = document.getElementById(idSelect);
  daftar.forEach((x) => {
    const option = document.createElement('option');
    option.value = x.id;
    option.textContent = x.label;
    select.appendChild(option);
  });
}

// Mengambil daftar provinsi dan komoditas dari server.
async function muatReferensiPantauan() {
  try {
    const response = await fetch('api/referensi');
    if (!response.ok) {
      throw new Error(`Server membalas status ${response.status}`);
    }
    const ref = await response.json();
    daftarProvinsi = ref.provinsi;
    daftarKomoditas = ref.komoditas;
    isiDropdown('pantauan-provinsi', daftarProvinsi);
    isiDropdown('pantauan-komoditas', daftarKomoditas);
  } catch (err) {
    console.error(err);
    tampilkanPesanPantauan('Gagal memuat pilihan provinsi dan komoditas. Muat ulang halaman.');
  }
}

// Menghapus semua pesan error di form.
function bersihkanErrorPantauan() {
  FIELD_PANTAUAN.concat('form').forEach((nama) => {
    document.getElementById(`pantauan-error-${nama}`).textContent = '';
  });
}

// Menampilkan pesan error per field dari balasan server.
function tampilkanErrorPantauan(galat) {
  Object.entries(galat).forEach(([nama, pesan]) => {
    const tempat = document.getElementById(`pantauan-error-${nama}`);
    if (tempat) tempat.textContent = pesan;
  });
}

// Kembali ke mode tambah (form kosong, tombol Batal disembunyikan).
function keluarModeUbah() {
  pantauanForm.reset();
  pantauanId.value = '';
  pantauanTombolSimpan.textContent = 'Simpan catatan';
  pantauanTombolBatal.hidden = true;
  bersihkanErrorPantauan();
}

// Masuk mode ubah: isi form dengan data catatan yang dipilih.
function masukModeUbah(item) {
  bersihkanErrorPantauan();
  pantauanId.value = item.id;
  document.getElementById('pantauan-provinsi').value = item.provinsi;
  document.getElementById('pantauan-komoditas').value = item.komoditas;
  document.getElementById('pantauan-catatan').value = item.catatan;
  document.getElementById('pantauan-status').value = item.status;
  pantauanTombolSimpan.textContent = 'Simpan perubahan';
  pantauanTombolBatal.hidden = false;
  pantauanForm.scrollIntoView({ behavior: 'smooth' });
  document.getElementById('pantauan-catatan').focus();
}

// Menghapus satu catatan setelah pengguna mengonfirmasi.
async function hapusPantauan(id) {
  const item = daftarPantauan.find((x) => x.id === id);
  const nama = item
    ? `${labelDari(daftarProvinsi, item.provinsi)} - ${labelDari(daftarKomoditas, item.komoditas)}`
    : 'catatan ini';
  if (!confirm(`Hapus catatan "${nama}"?`)) return;

  tampilkanPesanPantauan('Menghapus...');
  try {
    const response = await fetch(`api/pantauan/${encodeURIComponent(id)}`, { method: 'DELETE' });
    if (!response.ok && response.status !== 404) {
      throw new Error(`Server membalas status ${response.status}`);
    }
    if (pantauanId.value === id) keluarModeUbah();
    await muatDaftarPantauan();
  } catch (err) {
    console.error(err);
    tampilkanPesanPantauan('Gagal menghapus catatan. Periksa koneksi, lalu coba lagi.');
  }
}

// Tombol Ubah dan Hapus di tabel (satu pendengar untuk semua baris).
pantauanTbody.addEventListener('click', (event) => {
  const tombol = event.target.closest('button');
  if (!tombol) return;

  if (tombol.dataset.aksi === 'ubah') {
    const item = daftarPantauan.find((x) => x.id === tombol.dataset.id);
    if (item) masukModeUbah(item);
  }
  if (tombol.dataset.aksi === 'hapus') {
    hapusPantauan(tombol.dataset.id);
  }
});

pantauanTombolBatal.addEventListener('click', keluarModeUbah);

// Submit form: POST kalau tambah baru, PUT kalau sedang mengubah.
pantauanForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  bersihkanErrorPantauan();

  const idDiubah = pantauanId.value;
  const sedangUbah = idDiubah !== '';

  const dataKirim = {
    provinsi: document.getElementById('pantauan-provinsi').value,
    komoditas: document.getElementById('pantauan-komoditas').value,
    catatan: document.getElementById('pantauan-catatan').value,
    status: document.getElementById('pantauan-status').value,
  };

  pantauanTombolSimpan.disabled = true;
  try {
    const response = await fetch(
      sedangUbah ? `api/pantauan/${encodeURIComponent(idDiubah)}` : 'api/pantauan',
      {
        method: sedangUbah ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dataKirim),
      },
    );

    if (response.status === 400) {
      const hasil = await response.json();
      tampilkanErrorPantauan(hasil.galat || {});
      return;
    }
    if (response.status === 404) {
      keluarModeUbah();
      document.getElementById('pantauan-error-form').textContent =
        'Catatan tidak ditemukan, mungkin sudah dihapus. Daftar dimuat ulang.';
      await muatDaftarPantauan();
      return;
    }
    if (!response.ok) {
      throw new Error(`Server membalas status ${response.status}`);
    }

    keluarModeUbah();
    await muatDaftarPantauan();
  } catch (err) {
    console.error(err);
    document.getElementById('pantauan-error-form').textContent =
      'Gagal menyimpan catatan. Periksa koneksi, lalu coba lagi.';
  } finally {
    pantauanTombolSimpan.disabled = false;
  }
});

// Urutan awal: referensi dulu (supaya label tersedia), baru daftar catatan.
muatReferensiPantauan().then(muatDaftarPantauan);
// ===== SELESAI: CRUD pantauan (Fadhil) =====