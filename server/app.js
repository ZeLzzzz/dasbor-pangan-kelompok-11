
import express from 'express';
import { createStore } from '../lib/adapter.js';
import { ambilHarga, KOMODITAS, PROVINSI, BULAN, SUMBER, METODE } from '../lib/harga.js';
import { hitungPerubahan } from './hitung.js';

export const app = express();
app.use(express.json());

// Contoh route: daftar id komoditas, provinsi, dan bulan untuk mengisi form.
app.get('/api/referensi', (req, res) => {
  res.json({ komoditas: KOMODITAS, provinsi: PROVINSI, bulan: BULAN, sumber: SUMBER });
});

app.get('/api/harga', (req, res) => {
  try {
    const { komoditas, provinsi, periode } = req.query;

    if (
      typeof komoditas !== 'string' || !komoditas ||
      typeof provinsi !== 'string' || !provinsi
    ) {
      return res.status(400).json({
        pesan: 'Parameter komoditas dan provinsi wajib diisi.',
      });
    }

    const daftarKomoditas = komoditas.split(',').map((k) => k.trim());

    if (daftarKomoditas.some((k) => !KOMODITAS.some((item) => item.id === k))) {
      return res.status(400).json({ pesan: 'Komoditas tidak dikenal: mutu lain tidak dicampur.' });
    }

    if (!PROVINSI.some((p) => p.id === provinsi)) {
      return res.status(400).json({ pesan: 'Provinsi tidak dikenal.' });
    }

    // periode: kosong = seluruh data, YYYY-MM = satu bulan, YYYY-MM:YYYY-MM = rentang
    let dari = BULAN[0];
    let sampai = BULAN.at(-1);

    if (periode !== undefined && periode !== '') {
      if (typeof periode !== 'string') {
        return res.status(400).json({ pesan: 'Format periode tidak valid.' });
      }
      const rentang = periode.match(/^(\d{4}-\d{2}):(\d{4}-\d{2})$/);
      const satu = periode.match(/^(\d{4}-\d{2})$/);
      if (rentang) {
        dari = rentang[1];
        sampai = rentang[2];
      } else if (satu) {
        dari = satu[1];
        sampai = satu[1];
      } else {
        return res.status(400).json({ pesan: 'Format periode harus YYYY-MM atau YYYY-MM:YYYY-MM.' });
      }
      if (!BULAN.includes(dari) || !BULAN.includes(sampai)) {
        return res.status(400).json({ pesan: 'Bulan di luar data yang tersedia.' });
      }
      if (dari > sampai) {
        return res.status(400).json({ pesan: 'Bulan awal tidak boleh setelah bulan akhir.' });
      }
    }

    const seri = daftarKomoditas.map((k) => {
      const data = ambilHarga({ komoditas: k, provinsi, dari, sampai });
      return {
        ...data,
        perubahan_persen: hitungPerubahan(data.pasar_sama.rata_awal, data.pasar_sama.rata_akhir),
      };
    });

    return res.status(200).json({
      provinsi,
      periode: { dari, sampai },
      seri,
      metode: METODE,
      sumber: SUMBER,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ pesan: 'Gagal mengambil data harga.' });
  }
});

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