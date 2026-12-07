# GamePulse — Web App (VueJS)

Aplikasi web untuk **Tugas Besar Machine Learning — bentuk implementasi**:
model Gradient Boosting hasil training di **Google Colab** diekspor menjadi
`model.json` lalu dijalankan **100% di browser** oleh web app VueJS ini
(tanpa server, tanpa API, tanpa database).

```
Google Colab (training + tuning + ekspor)  →  model.json  →  Web App VueJS (inferensi di browser)
```

## Fitur
- Form spesifikasi konsep game (**hanya atribut pra-rilis** — anti-leakage):
  genre, tag, kategori toko, harga/bulan/platform, kelengkapan konten.
- Inferensi identik dengan scikit-learn — diverifikasi lewat parity test
  (selisih maksimum JS vs Python **2.9e-16**).
- Zona keputusan **Risiko / Menengah / Potensi Tinggi** memakai ambang
  `warn`/`good` yang ikut diekspor dari model (kalibrasi data latih, Part 2).
- Panel insight dari hasil analisis Part 1 + info hyperparameter hasil tuning.

## Menjalankan lokal
```bash
cd webapp
npm install
npm run dev        # buka http://localhost:5173
npm run build      # hasil produksi di dist/
```

## Mengganti model dengan hasil Colab (PENTING)
File bawaan `public/model.json` adalah **model contoh hasil uji** (ditandai
`"source": "synthetic-sample"` — aplikasi menampilkan peringatan kuning bila
masih memakai file ini).

1. Jalankan `GamePulse_Part2.ipynb` di Colab sampai sel *6 · Deployment*.
2. Unduh `model.json` dari panel Files Colab.
3. Timpa `webapp/public/model.json` dengan file tersebut.
4. Muat ulang halaman — peringatan contoh akan hilang otomatis.

## Struktur
```
webapp/
├── index.html
├── vite.config.js
├── public/
│   └── model.json          # model GB (ganti dengan hasil Colab Anda)
└── src/
    ├── main.js
    ├── App.vue             # UI: form + hasil + insight
    └── inference.js        # walk pohon + sigmoid — identik dengan notebook
```
