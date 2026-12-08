/**
 * Inferensi Gradient Boosting di JavaScript.
 * Logika ini identik dengan sel parity-check di GamePulse_Part2.ipynb:
 * raw = init + lr * sum(walk(tree, x));  proba = sigmoid(raw).
 * Terverifikasi identik dengan scikit-learn (selisih maks < 1e-6).
 */

function walk(nodes, x) {
  let i = 0
  while (!('v' in nodes[i])) {
    const n = nodes[i]
    i = x[n.f] <= n.t ? n.l : n.r
  }
  return nodes[i].v
}

export function predict(model, x) {
  let raw = model.init
  for (const tree of model.trees) {
    raw += model.lr * walk(tree, x)
  }
  return 1 / (1 + Math.exp(-raw))
}

/** Zona keputusan: ambang WARN/GOOD ikut dari model.json (hasil kalibrasi data latih). */
export function zoneOf(model, p) {
  if (p >= model.good) {
    return {
      key: 'high',
      label: 'Potensi Tinggi',
      color: '#22c55e',
      desc: 'Konsep ini berada di atas persentil 60 data latih, jadi peluang mencapai ≥ 20.000 owner tergolong baik berdasarkan pola historis.',
    }
  }
  if (p >= model.warn) {
    return {
      key: 'mid',
      label: 'Menengah',
      color: '#f59e0b',
      desc: 'Peluang sedang. Perkuat atribut halaman toko (kelengkapan tag/kategori, media) sebelum memutuskan produksi.',
    }
  }
  return {
    key: 'low',
    label: 'Risiko Tinggi',
    color: '#ef4444',
    desc: 'Peluang rendah menurut pola historis. Evaluasi ulang konsep: genre, harga, atau daya tarik halaman toko perlu digarap serius.',
  }
}
