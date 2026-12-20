const adaAngka = (x) => typeof x === "number" && Number.isFinite(x);

export function statusTren(selisih) {
  if (selisih > 0) return "naik";
  if (selisih < 0) return "turun";
  return "tetap";
}

export function hitungPersenPerubahan(awal, akhir) {
  if (!adaAngka(awal) || awal === 0 || !adaAngka(akhir)) {
    return { ok: false, alasan: "tidak dapat dihitung" };
  }
  const selisih = akhir - awal;
  return { ok: true, selisih, persen: (selisih / awal) * 100, status: statusTren(selisih) };
}

export function ringkasPerubahan(pasarSama) {
  const hasil = hitungPersenPerubahan(pasarSama?.rata_awal, pasarSama?.rata_akhir);
  return { ...hasil, nPasar: pasarSama?.n_pasar ?? 0 };
}

export function ringkasVolatilitas(v) {
  if (!v || !adaAngka(v.cv)) {
    return { ok: false, teks: "tidak dapat dihitung", alasan: v?.alasan ?? "data tidak tersedia", nBulan: v?.n_bulan ?? 0 };
  }
  return { ok: true, teks: `${v.cv.toFixed(1).replace(".", ",")}%`, nBulan: v.n_bulan };
}

export function validasiKonsistensi(items) {
  if (!Array.isArray(items) || items.length === 0) return { ok: false, alasan: "data kosong" };
  if (new Set(items.map((d) => d.mutu)).size > 1) return { ok: false, alasan: "campuran mutu ditolak" };
  if (new Set(items.map((d) => d.priceflag)).size > 1) return { ok: false, alasan: "campuran priceflag ditolak" };
  return { ok: true };
}

export function formatRupiah(n) {
  if (!adaAngka(n)) return "-";
  return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(n);
}

export function formatPersen(p) {
  if (!adaAngka(p)) return "tidak dapat dihitung";
  return `${p > 0 ? "+" : ""}${p.toFixed(1).replace(".", ",")}%`;
}