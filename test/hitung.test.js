import test from 'node:test';
import assert from 'node:assert/strict';
import { hitungPerubahan } from '../server/hitung.js';

test('10.000 ke 12.000 = 20%', () => assert.equal(hitungPerubahan(10000, 12000), 20));
test('acuan nol = null', () => assert.equal(hitungPerubahan(0, 12000), null));
test('acuan null = null', () => assert.equal(hitungPerubahan(null, 12000), null));
test('acuan undefined = null', () => assert.equal(hitungPerubahan(undefined, 12000), null));
test('acuan negatif atau harga akhir kosong = null', () => {
  assert.equal(hitungPerubahan(-1000, 12000), null);
  assert.equal(hitungPerubahan(10000, null), null);
});