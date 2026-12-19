import express from 'express';
import { createStore } from '../lib/adapter.js';
import { KOMODITAS, PROVINSI, BULAN, SUMBER } from '../lib/harga.js';

export const app = express();
app.use(express.json());

// Contoh route: daftar id komoditas, provinsi, dan bulan untuk mengisi form.
app.get('/api/referensi', (req, res) => {
  res.json({ komoditas: KOMODITAS, provinsi: PROVINSI, bulan: BULAN, sumber: SUMBER });
});

// TODO kelompok (Sesi 7): GET /api/harga?komoditas=…&provinsi=…&periode=YYYY-MM:YYYY-MM
//   - Komoditas tidak dikenal (mutu lain) -> 400 dengan pesan "mutu lain tidak dicampur".
//   - Provinsi tidak dikenal, periode salah format, atau bulan awal setelah bulan akhir -> 400.
//   - Jalur B: komoditas boleh lebih dari satu, dipisah koma (beras-medium,gula-lokal,minyak-nabati).
//   - Ambil data dengan ambilHarga() dari ../lib/harga.js (sudah berisi pasar_sama dan volatilitas).
//   - Hitung persen perubahan dengan fungsi buatan kelompok, misalnya di server/hitung.js,
//     dari pasar_sama.rata_awal dan pasar_sama.rata_akhir. Nol atau kosong -> null, bukan dibagi.
//   - Kirim hasilnya sebagai JSON beserta SUMBER (atribusi).

// TODO kelompok (Sesi 7–8): CRUD /api/pantauan
//   - Simpan lewat createStore('pantauan') dari ../lib/adapter.js (lihat README).
//   - Field: provinsi, komoditas, catatan tindak lanjut, status. Validasi semuanya di server, jangan hanya di form.
//   - GET /api/pantauan -> 200 berisi daftar.
//   - POST -> 201 kalau berhasil; 400 + pesan per field kalau tidak valid (termasuk body kosong).
//   - PUT /api/pantauan/:id -> 200; 400 kalau tidak valid; 404 kalau id tidak ada.
//   - DELETE /api/pantauan/:id -> 204; 404 kalau id tidak ada.
//   - Simpan hanya field yang diizinkan; jangan langsung menyimpan seluruh req.body.

// ===== MULAI: CRUD pantauan (Fadhil) =====
let pantauanStore;
function getPantauanStore() {
  pantauanStore ??= createStore('pantauan');
  return pantauanStore;
}

const STATUS_PANTAUAN = ['Belum Ditindaklanjuti', 'Dalam Proses', 'Selesai'];
const MAKS_CATATAN = 500;

// Memeriksa isi kiriman. Mengembalikan { data, galat }.
// galat berisi pesan per field; kalau kosong berarti data valid.
function validasiPantauan(body) {
  const galat = {};

  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    return { data: null, galat: { form: 'Isi permintaan harus berupa objek JSON.' } };
  }

  if (!PROVINSI.some((p) => p.id === body.provinsi)) {
    galat.provinsi = 'Provinsi wajib dipilih dari daftar.';
  }
  if (!KOMODITAS.some((k) => k.id === body.komoditas)) {
    galat.komoditas = 'Komoditas wajib dipilih dari daftar.';
  }

  const catatan = typeof body.catatan === 'string' ? body.catatan.trim() : '';
  if (catatan === '') {
    galat.catatan = 'Catatan tindak lanjut wajib diisi.';
  } else if (catatan.length > MAKS_CATATAN) {
    galat.catatan = `Catatan maksimal ${MAKS_CATATAN} karakter.`;
  }

  if (!STATUS_PANTAUAN.includes(body.status)) {
    galat.status = 'Status harus salah satu dari: ' + STATUS_PANTAUAN.join(', ') + '.';
  }

  if (Object.keys(galat).length > 0) {
    return { data: null, galat };
  }
  return {
    data: { provinsi: body.provinsi, komoditas: body.komoditas, catatan, status: body.status },
    galat: {},
  };
}

app.get('/api/pantauan', async (req, res) => {
  try {
    const daftar = await getPantauanStore().list();
    res.status(200).json(daftar);
  } catch (err) {
    console.error(err);
    res.status(500).json({ pesan: 'Gagal membaca daftar pantauan.' });
  }
});

app.post('/api/pantauan', async (req, res) => {
  const { data, galat } = validasiPantauan(req.body);
  if (!data) {
    return res.status(400).json({ pesan: 'Data tidak valid.', galat });
  }
  try {
    const item = await getPantauanStore().create(data);
    res.status(201).json(item);
  } catch (err) {
    console.error(err);
    res.status(500).json({ pesan: 'Gagal menyimpan catatan pantauan.' });
  }
});

app.put('/api/pantauan/:id', async (req, res) => {
  const { data, galat } = validasiPantauan(req.body);
  if (!data) {
    return res.status(400).json({ pesan: 'Data tidak valid.', galat });
  }
  try {
    const item = await getPantauanStore().update(req.params.id, data);
    if (!item) {
      return res.status(404).json({ pesan: 'Catatan pantauan tidak ditemukan.' });
    }
    res.status(200).json(item);
  } catch (err) {
    console.error(err);
    res.status(500).json({ pesan: 'Gagal mengubah catatan pantauan.' });
  }
});
app.delete('/api/pantauan/:id', async (req, res) => {
  try {
    const berhasil = await getPantauanStore().remove(req.params.id);
    if (!berhasil) {
      return res.status(404).json({ pesan: 'Catatan pantauan tidak ditemukan.' });
    }
    res.status(204).end();
  } catch (err) {
    console.error(err);
    res.status(500).json({ pesan: 'Gagal menghapus catatan pantauan.' });
  }
});
// ===== SELESAI: CRUD pantauan (Fadhil) =====