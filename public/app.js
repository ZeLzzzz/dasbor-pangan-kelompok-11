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

function tampilkanPesanPantauan(teks) {
  pantauanPesan.textContent = teks;
}

// Membuat satu baris tabel dari satu catatan.
function buatBarisPantauan(item) {
  const tr = document.createElement('tr');

  [item.provinsi, item.komoditas, item.catatan, item.status].forEach((isi) => {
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

muatDaftarPantauan();
// ===== SELESAI: CRUD pantauan (Fadhil) =====