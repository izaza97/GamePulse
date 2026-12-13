# GamePulse 🎮

**Prediksi Potensi Sukses Game Indie di Steam** — Tugas Besar Machine Learning
(Muhammad I'zaz Zauhair Suyono · 202343501531 · Teknik Informatika, Universitas Indraprasta PGRI).

GamePulse adalah sistem pendukung keputusan untuk studio game indie. Aplikasi ini
memperkirakan peluang sebuah **konsep game** mencapai **≥ 20.000 owner di Steam**
*sebelum* game diproduksi, memakai alur CRISP-DM, algoritma Gradient Boosting
hasil tuning, dan web app VueJS yang menjalankan model langsung di browser.

**Demo:** <https://game-pulse-theta.vercel.app>
· **Notebook Colab:** <https://colab.research.google.com/drive/1OhUNoMsweYqbERVW3nKjyDFpe0bEseof>

## Ringkasan

| Aspek | Keterangan |
|---|---|
| Masalah | Klasifikasi biner: game indie "sukses" (≥ 20.000 estimated owners) atau tidak |
| Data | [Steam Games Dataset](https://www.kaggle.com/datasets/fronkongames/steam-games-dataset) (Kaggle, `fronkongames`) |
| Cakupan data | Genre **Indie**, rilis **2015–2024**, minimal **10 ulasan**, tanpa duplikat |
| Fitur | **45 fitur pra-rilis** (anti data leakage): 8 genre, 18 tag, 8 kategori toko, 11 numerik |
| Algoritma | Logistic Regression, Random Forest, Gradient Boosting — dibandingkan dengan *tuning* (GridSearchCV / RandomizedSearchCV) |
| Model deployment | Gradient Boosting hasil tuning, diekspor ke `model.json` |
| Target proposal | ROC-AUC ≥ 0,75 dan F1-Score ≥ 0,55 pada data uji |
| Web app | Vue 3 + Vite, inferensi 100% di browser (tanpa server, API, atau database) |

## Struktur repositori

```
GamePulse/
├── README.md                 ← file ini
└── webapp/                   ← web app VueJS
    ├── public/model.json     ← model Gradient Boosting hasil Colab
    ├── src/
    │   ├── App.vue           ← antarmuka (form, skor, insight, info model)
    │   ├── inference.js      ← inferensi Gradient Boosting di JavaScript
    │   ├── main.js
    │   ├── base.css
    │   └── tokens.css
    ├── index.html
    ├── vite.config.js
    └── package.json
```

Notebook Colab (preprocessing, tuning, evaluasi, analisis *goodfit*, dan ekspor
`model.json`) dijalankan di Google Colab — lihat tautan di bagian atas.

## Alur implementasi

```
Kaggle (Steam Games Dataset)
        │
        ▼
Google Colab
  preprocessing → tuning 3 algoritma → evaluasi → analisis goodfit
        │
        ▼
   model.json  (Gradient Boosting, 150 pohon, ±100 KB)
        │
        ▼
Web App VueJS (webapp/) — inferensi di browser
  skor peluang 0–100% + zona Risiko / Menengah / Potensi Tinggi
```

## Model yang dipakai web app

`webapp/public/model.json` berisi Gradient Boosting hasil tuning:

| Parameter | Nilai |
|---|---|
| Jumlah pohon (`n_estimators`) | 150 |
| `learning_rate` | 0,1 |
| `max_depth` | 4 |
| `subsample` | 1,0 |
| `min_samples_leaf` | 5 |
| Jumlah fitur | 45 |
| Ambang zona `warn` / `good` | ≈ 0,178 / ≈ 0,369 |

**Cara inferensi** (identik dengan scikit-learn, sudah diverifikasi di notebook):

```
raw   = init + learning_rate × Σ nilai_daun(pohon_i, x)
peluang = 1 / (1 + e^(−raw))
```

**Zona keputusan** memakai ambang yang ikut diekspor di `model.json`, dihitung
dari **data latih** (bukan data uji) agar evaluasi tetap tidak bias:

| Zona | Kondisi | Arti |
|---|---|---|
| Potensi Tinggi | peluang ≥ `good` (persentil 60 data latih) | Peluang tergolong baik berdasarkan pola historis |
| Menengah | `warn` ≤ peluang < `good` | Perkuat kelengkapan halaman toko sebelum produksi |
| Risiko | peluang < `warn` (persentil 25 data latih) | Peluang rendah menurut pola historis |

## Fitur web app

- Form spesifikasi konsep game: genre, tag, kategori toko, harga, bulan rilis,
  platform (Windows/Mac/Linux), jumlah achievements, bahasa, screenshot, trailer,
  dan usia 18+.
- Skor peluang sukses 0–100% beserta zona keputusannya.
- Panel insight dari analisis data historis dan info hyperparameter model.
- Berjalan sepenuhnya di sisi klien — tidak ada data yang dikirim ke server.

## Menjalankan secara lokal

Prasyarat: Node.js dan npm.

```bash
cd webapp
npm install
npm run dev        # buka http://localhost:5173
npm run build      # hasil produksi ada di webapp/dist/
npm run preview    # pratinjau hasil build
```

## Mengganti model dengan hasil Colab

1. Jalankan notebook Colab sampai sel **6 · Deployment** (menghasilkan `model.json`).
2. Unduh `model.json` dari panel **Files** di Colab.
3. Timpa `webapp/public/model.json` dengan file tersebut, lalu commit ke `main`.
4. Vercel akan men-deploy ulang secara otomatis.

> Pastikan `model.json` berasal dari **run notebook yang sama** dengan angka
> evaluasi di laporan, supaya parameter dan hasil yang dilaporkan konsisten
> dengan model yang dipakai web app.

## Deployment (Vercel)

Repositori ini terhubung ke Vercel dan di-deploy otomatis setiap ada push ke `main`.
Pengaturan yang dipakai: framework **Vite**, **Root Directory** `webapp`,
build command `npm run build`, output directory `dist`.

## Catatan dan keterbatasan

- Seluruh fitur bersifat **pra-rilis** sehingga tidak ada kebocoran data
  (*data leakage*) dari metrik pasca-rilis seperti jumlah ulasan.
- Prediksi adalah **estimasi peluang berdasarkan pola historis**, bukan jaminan
  kesuksesan sebuah game.
- Label "sukses" didefinisikan dari batas bawah *estimated owners* di dataset
  Kaggle, yang sendiri merupakan perkiraan, bukan angka penjualan resmi.
- Model dilatih pada game indie rilis 2015–2024; hasilnya kurang relevan untuk
  genre non-indie atau periode di luar rentang tersebut.

## Sumber data dan teknologi

- Dataset: [Steam Games Dataset](https://www.kaggle.com/datasets/fronkongames/steam-games-dataset) oleh `fronkongames` (Kaggle).
- Pelatihan: Python, scikit-learn, pandas, NumPy, Matplotlib di Google Colab.
- Web app: Vue 3, Vite 6, Fontsource (Bungee, Chivo, Silkscreen).

## Penulis

Muhammad I'zaz Zauhair Suyono — NPM 202343501531 — Kelas R7T
Teknik Informatika, Fakultas Teknik dan Ilmu Komputer, Universitas Indraprasta PGRI.
