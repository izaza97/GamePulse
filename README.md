# GamePulse 🎮

**Prediksi Potensi Sukses Game Indie di Steam** — Tugas Besar Machine Learning
(Muhammad I'zaz Zauhair Suyono · 202343501531).

Sistem pendukung keputusan untuk studio game indie: memprediksi peluang sebuah
konsep game mencapai ≥ 20.000 owner **sebelum** diproduksi, dengan alur
CRISP-DM, algoritma Gradient Boosting (tuned), dan implementasi web app VueJS.

## Struktur repositori

| Path | Isi |
|---|---|
| [`GamePulse_Part2.ipynb`](GamePulse_Part2.ipynb) | Notebook Colab **Part 2** — preprocessing, tuning 3 algoritma (GridSearch/RandomizedSearch), evaluasi penuh, analisis goodfit, ekspor `model.json`, generator PDF laporan |
| [`webapp/`](webapp/) | **Web app VueJS** — menjalankan model `model.json` 100% di browser (lihat [webapp/README.md](webapp/README.md)) |
| `README.md` | File ini |

## Alur implementasi

```
Kaggle (Steam Games Dataset)
        │
        ▼
Google Colab — GamePulse_Part2.ipynb
  preprocessing → tuning → evaluasi → analisis goodfit
        │
        ▼
   model.json  (Gradient Boosting ±140 KB, 400 pohon)
        │
        ▼
Web App VueJS (webapp/) — inferensi di browser, tanpa server
  skor peluang 0–100% + zona Risiko / Menengah / Potensi Tinggi
```

## Menjalankan web app

```bash
cd webapp
npm install
npm run dev        # http://localhost:5173
```

`public/model.json` bawaan adalah **model contoh** — ganti dengan hasil unduhan
Colab (sel *6 · Deployment*) agar prediksi memakai data Kaggle asli.

## Catatan
- Seluruh fitur bersifat **pra-rilis** (anti data leakage).
- Prediksi berupa **estimasi peluang**, bukan jaminan kesuksesan.
- Link Colab Part 1/2:
  <https://colab.research.google.com/drive/1OhUNoMsweYqbERVW3nKjyDFpe0bEseof>
