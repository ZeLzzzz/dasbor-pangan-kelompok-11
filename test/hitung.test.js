import { test } from "node:test";
import assert from "node:assert/strict";
import {
  hitungPersenPerubahan, ringkasPerubahan, ringkasVolatilitas,
  validasiKonsistensi, formatPersen, formatRupiah,
} from "../public/hitung.js";

test("10.000 ke 12.000 = +20%", () => {
  const r = hitungPersenPerubahan(10000, 12000);
  assert.equal(r.persen, 20);
  assert.equal(r.status, "naik");
});

test("harga turun dan harga sama", () => {
  assert.equal(hitungPersenPerubahan(12000, 10800).persen, -10);
  assert.equal(hitungPersenPerubahan(5000, 5000).status, "tetap");
});

test("acuan nol/null/undefined/NaN tidak menjadi pembagi", () => {
  for (const awal of [0, null, undefined, NaN]) {
    const r = hitungPersenPerubahan(awal, 12000);
    assert.equal(r.ok, false);
    assert.equal(r.alasan, "tidak dapat dihitung");
  }
  assert.equal(hitungPersenPerubahan(10000, null).ok, false);
});

test("ringkasPerubahan membawa jumlah pasar", () => {
  const r = ringkasPerubahan({ n_pasar: 4, rata_awal: 10000, rata_akhir: 12000 });
  assert.equal(r.persen, 20);
  assert.equal(r.nPasar, 4);
  assert.equal(ringkasPerubahan(undefined).ok, false);
});

test("volatilitas null menampilkan alasan dan n_bulan", () => {
  const r = ringkasVolatilitas({ cv: null, n_bulan: 1, alasan: "kurang dari 2 bulan" });
  assert.equal(r.ok, false);
  assert.equal(r.alasan, "kurang dari 2 bulan");
  assert.equal(r.nBulan, 1);
  assert.equal(ringkasVolatilitas({ cv: 5.25, n_bulan: 12 }).teks, "5,3%");
});

test("campuran mutu dan priceflag ditolak", () => {
  assert.equal(validasiKonsistensi([{ mutu: "a", priceflag: "aggregate" }, { mutu: "b", priceflag: "aggregate" }]).ok, false);
  assert.equal(validasiKonsistensi([{ mutu: "a", priceflag: "aggregate" }, { mutu: "a", priceflag: "actual" }]).ok, false);
  assert.equal(validasiKonsistensi([{ mutu: "a", priceflag: "aggregate" }]).ok, true);
});

test("format", () => {
  assert.equal(formatPersen(20), "+20,0%");
  assert.equal(formatPersen(NaN), "tidak dapat dihitung");
  assert.equal(formatRupiah(null), "-");
});