import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';

// Pastikan tes selalu memakai penyimpanan memori, bukan Redis production.
delete process.env.UPSTASH_REDIS_REST_URL;
delete process.env.UPSTASH_REDIS_REST_TOKEN;
delete process.env.KV_REST_API_URL;
delete process.env.KV_REST_API_TOKEN;
process.env.ADAPTER_DRIVER = 'memory';

import { app } from '../server/app.js';

let server;
let base;
before(async () => {
  server = app.listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

test('POST /api/pantauan menolak data kosong dan tidak valid dengan 400 + galat per field', async () => {
  const res = await fetch(`${base}/api/pantauan`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({}),
  });
  assert.equal(res.status, 400);
  const body = await res.json();
  assert.ok(body.galat.provinsi);
  assert.ok(body.galat.komoditas);
  assert.ok(body.galat.catatan);
  assert.ok(body.galat.status);
});

test('CRUD lengkap /api/pantauan (GET, POST, PUT, DELETE) dan 404 untuk id tidak ada', async () => {
  // Daftar awal kosong
  const resAwal = await fetch(`${base}/api/pantauan`);
  assert.equal(resAwal.status, 200);
  assert.deepEqual(await resAwal.json(), []);

  // Tambah catatan baru (field ekstra yang tidak diizinkan harus diabaikan)
  const resBuat = await fetch(`${base}/api/pantauan`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      provinsi: 'bali',
      komoditas: 'beras-medium',
      catatan: 'Cek pasokan pasar minggu ini.',
      status: 'Belum Ditindaklanjuti',
      ekstra: 'tidak boleh tersimpan',
    }),
  });
  assert.equal(resBuat.status, 201);
  const dibuat = await resBuat.json();
  assert.ok(dibuat.id);
  assert.equal(dibuat.provinsi, 'bali');
  assert.equal(dibuat.komoditas, 'beras-medium');
  assert.equal(dibuat.catatan, 'Cek pasokan pasar minggu ini.');
  assert.equal(dibuat.status, 'Belum Ditindaklanjuti');
  assert.equal('ekstra' in dibuat, false);

  // Tampil di daftar
  const resDaftar = await fetch(`${base}/api/pantauan`);
  assert.equal(resDaftar.status, 200);
  const daftar = await resDaftar.json();
  assert.equal(daftar.length, 1);
  assert.equal(daftar[0].id, dibuat.id);

  // Ubah catatan
  const resUbah = await fetch(`${base}/api/pantauan/${encodeURIComponent(dibuat.id)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      provinsi: 'bali',
      komoditas: 'beras-medium',
      catatan: 'Sudah dicek di 3 pasar utama.',
      status: 'Dalam Proses',
    }),
  });
  assert.equal(resUbah.status, 200);
  const diubah = await resUbah.json();
  assert.equal(diubah.id, dibuat.id);
  assert.equal(diubah.status, 'Dalam Proses');
  assert.equal(diubah.catatan, 'Sudah dicek di 3 pasar utama.');

  // PUT id tidak ada -> 404
  const resPut404 = await fetch(`${base}/api/pantauan/id-tidak-ada`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      provinsi: 'bali',
      komoditas: 'beras-medium',
      catatan: 'Tes 404.',
      status: 'Selesai',
    }),
  });
  assert.equal(resPut404.status, 404);

  // Hapus catatan -> 204
  const resHapus = await fetch(`${base}/api/pantauan/${encodeURIComponent(dibuat.id)}`, {
    method: 'DELETE',
  });
  assert.equal(resHapus.status, 204);

  // Hapus ulang -> 404
  const resHapus404 = await fetch(`${base}/api/pantauan/${encodeURIComponent(dibuat.id)}`, {
    method: 'DELETE',
  });
  assert.equal(resHapus404.status, 404);
});
