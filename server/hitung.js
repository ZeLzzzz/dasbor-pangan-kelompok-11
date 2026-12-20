
export function hitungPerubahan(rataAwal, rataAkhir) {
  // Harga awal harus berupa angka positif.
  if (
    typeof rataAwal !== 'number' ||
    !Number.isFinite(rataAwal) ||
    rataAwal <= 0
  ) {
    return null;
  }

  // Harga akhir harus berupa angka yang valid.
  if (
    typeof rataAkhir !== 'number' ||
    !Number.isFinite(rataAkhir)
  ) {
    return null;
  }

  const perubahan = ((rataAkhir - rataAwal) / rataAwal) * 100;

  return Math.round(perubahan * 100) / 100;
}
