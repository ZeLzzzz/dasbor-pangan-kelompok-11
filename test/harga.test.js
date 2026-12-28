import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { app } from '../server/app.js';

let server;
let base;
before(async () => {
  server = app.listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

test('GET /api/harga menolak komoditas mutu lain dengan 400', async () => {
  const res = await fetch(`${base}/api/harga?komoditas=beras-premium&provinsi=bali&periode=2023-01:2024-01`);
  assert.equal(res.status, 400);
  const body = await res.json();
  assert.match(body.pesan, /mutu lain tidak dicampur/i);
});

test('GET /api/harga menolak provinsi tidak dikenal dan periode tidak valid dengan 400', async () => {
  const resProv = await fetch(`${base}/api/harga?komoditas=beras-medium&provinsi=atlantis&periode=2023-01:2024-01`);
  assert.equal(resProv.status, 400);

  const resFormat = await fetch(`${base}/api/harga?komoditas=beras-medium&provinsi=bali&periode=2023`);
  assert.equal(resFormat.status, 400);

  const resUrutan = await fetch(`${base}/api/harga?komoditas=beras-medium&provinsi=bali&periode=2024-01:2023-01`);
  assert.equal(resUrutan.status, 400);

  const resKosong = await fetch(`${base}/api/harga?provinsi=bali`);
  assert.equal(resKosong.status, 400);
});

test('GET /api/harga mengembalikan multi-komoditas dengan jumlah pasar, metode, dan sumber', async () => {
  const res = await fetch(
    `${base}/api/harga?komoditas=beras-medium,gula-lokal,minyak-nabati&provinsi=bali&periode=2023-01:2024-01`,
  );
  assert.equal(res.status, 200);
  const body = await res.json();

  assert.equal(body.provinsi, 'bali');
  assert.deepEqual(body.periode, { dari: '2023-01', sampai: '2024-01' });
  assert.equal(body.seri.length, 3);
  assert.ok(Array.isArray(body.metode) && body.metode.length > 0);
  assert.match(body.sumber.atribusi, /WFP/i);

  for (const item of body.seri) {
    assert.equal(typeof item.pasar_sama.n_pasar, 'number');
    assert.ok(item.data.length > 0);
    assert.equal(typeof item.data[0].n_pasar, 'number');
    assert.ok('volatilitas' in item);
    assert.ok('perubahan_persen' in item);
  }
});

test('GET /api/harga mendukung periode kosong dan satu bulan YYYY-MM', async () => {
  const resKosong = await fetch(`${base}/api/harga?komoditas=beras-medium&provinsi=bali`);
  assert.equal(resKosong.status, 200);
  const bodyKosong = await resKosong.json();
  assert.equal(bodyKosong.periode.dari, '2020-01');
  assert.ok(bodyKosong.seri[0].data.length > 12);

  const resSatu = await fetch(`${base}/api/harga?komoditas=beras-medium&provinsi=bali&periode=2023-01`);
  assert.equal(resSatu.status, 200);
  const bodySatu = await resSatu.json();
  assert.deepEqual(bodySatu.periode, { dari: '2023-01', sampai: '2023-01' });
  assert.equal(bodySatu.seri[0].perubahan_persen, null);
  assert.equal(bodySatu.seri[0].volatilitas.cv, null);
});
