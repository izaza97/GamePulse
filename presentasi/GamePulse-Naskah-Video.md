# Naskah Video YouTube — GamePulse (Tugas Besar Machine Learning)

**Pembawa:** Muhammad I'zaz Zauhair Suyono · NPM 202343501531
**Durasi total:** ±10 menit · **Struktur:** Ide aplikasi → Proses pembuatan model → Menjalankan aplikasi

> **Tips rekaman:** gunakan OBS/Screen Recorder, rekam layar penuh browser. Sebutkan
> angka skor **persis yang tampil di layar** saat merekam (contoh terverifikasi pada
> kondisi default aplikasi: **18,2% — Menengah**; angka bisa berubah bila model diperbarui).

---

## Scene 1 — Opening (0:00–0:40)

**[VISUAL: layar penuh aplikasi GamePulse → zoom ke wordmark GAMEPULSE]**

> Halo, saya Muhammad I'zaz Zauhair Suyono, NPM 202343501531. Ini tugas akhir mata
> kuliah Machine Learning saya: **GamePulse** — aplikasi yang memprediksi peluang sukses
> sebuah game indie di Steam *sebelum* game itu diproduksi. Di video ini saya bahas tiga
> hal: **ide aplikasinya, proses pembuatan modelnya, dan cara menjalankan aplikasinya.**

---

## Scene 2 — Ide Aplikasi (0:40–2:40)

**[VISUAL: slide latar belakang → animasi ikon input → ikon kotak "ML" → ikon skor]**

> Bayangkan tahun 2024 kemarin: sekitar **18.900 game** dirilis di Steam, tapi median
> pendapatan seumur hidup sebuah game cuma sekitar **$249**. Studio indie dengan tim
> kurang dari 10 orang cuma punya modal untuk 1–2 proyek per tahun — salah pilih konsep,
> tutup.
>
> Pertanyaannya: dari 10 ide konsep, mana yang paling layak dibawa ke produksi?
> GamePulse menjawabnya dengan **klasifikasi biner**: sebuah game dianggap sukses bila
> mencapai **20.000 owner** — ambang "terlihat di pasar". Inputnya semua atribut yang
> sudah diketahui *sebelum* rilis: harga, genre, tag, kategori, platform, jumlah bahasa,
> kelengkapan halaman toko, dan bulan rilis. Outputnya: **skor peluang 0 sampai 100
> persen**, lengkap dengan zona — Potensi Tinggi, Menengah, atau Risiko Tinggi — plus
> rekomendasi atribut mana yang harus diperkuat. Kenapa machine learning? Karena
> pengaruh kombinasi atribut itu saling mengunci dan terlalu kompleks untuk aturan
> manual — polanya harus dipelajari dari data.

---

## Scene 3 — Proses Pembuatan Model (2:40–6:40)

**[VISUAL: diagram CRISP-DM 6 fase → cuplikan notebook: sel data & tabel metrik → sel ekspor model.json → animasi paritas JS vs sklearn]**

> Prosesnya memakai kerangka **CRISP-DM**, enam fase.
>
> **Data**: saya memakai Steam Games Dataset dari Kaggle — seluruh katalog Steam, 39
> kolom. Setelah difilter genre Indie, dibatasi rentang tahunnya, dan diberi ambang
> minimal ulasan supaya game-nya benar-benar terekspos pasar, tersisa sekitar **36.600
> baris** dari 125.855 baris mentah. Satu prinsip penting: **anti-leakage** — atribut
> pasca-rilis seperti jumlah ulasan dan pendapatan dilarang masuk sebagai fitur; itu
> hanya untuk menyaring data.
>
> **Fitur**: dari situ lahir **45 fitur** — harga yang di-clip outliernya, status gratis,
> jumlah platform, jumlah bahasa dan achievements yang di-log, lalu one-hot untuk genre,
> tag, dan kategori populer, plus bulan rilis. Semua tersedia sebelum game rilis.
>
> **Modeling**: tiga algoritma diuji — Logistic Regression sebagai baseline, Random
> Forest, dan Gradient Boosting. Di data uji, ROC-AUC mereka berturut-turut **0,75 ·
> 0,78 · 0,78** dengan F1 terbaik ada di Gradient Boosting, **0,56**. Yang akhirnya
> dipilih **Gradient Boosting**: performanya setara Random Forest, tapi ukuran
> artefaknya cuma **±177 kilobyte** — dibanding puluhan megabyte — jadi praktis untuk
> diekspor.
>
> **Evaluasi & Deployment**: modelnya diperiksa dengan ROC-AUC, F1, dan confusion
> matrix, lalu diekspor ke **model.json** — 250 pohon, 173 KB. Ekspor ini diverifikasi
> dengan menjalankan logika yang sama di JavaScript: **selisih prediksinya 1,59 kali 10
> pangkat minus 7** — lolos toleransi. Artinya, model yang sama berjalan **100% di
> browser**, tanpa server.

---

## Scene 4 — Menjalankan Aplikasi (6:40–9:10)

**[VISUAL: rekaman layar penuh — isi form langkah demi langkah, zoom ke panel skor saat angka berubah]**

> Sekarang kita lihat aplikasinya langsung. Saya buka di browser — ini web app VueJS,
> tidak perlu install apa pun.
>
> Di sini ada form input: **harga** — saya isi 4,99 dolar; **bulan rilis** — Juni;
> platform: Windows dan Mac; kelengkapan konten: achievements, jumlah bahasa, screenshot,
> trailer. Lalu pilih **genre** — misalnya Indie; beberapa **tag** — Story Rich,
> Atmospheric; dan **kategori** — Single-player, Steam Achievements.
>
> Perhatikan: **tidak ada tombol kirim**. Setiap kali saya mengubah sesuatu, skor
> dihitung ulang seketika — karena modelnya jalan di browser saya. Panel kanan
> menampilkan **skor peluang**, gauge-nya, **zona** hasil keputusan — di sini menengah,
> **18,2 persen** — dan **rekomendasi**: atribut mana yang paling berpengaruh untuk
> diperkuat sebelum produksi. Kalau saya tambah kelengkapan halaman toko dan pilih
> atribut yang lebih kuat, skornya bergerak naik — itulah fungsi alat ini: melihat
> *dampak* setiap keputusan desain terhadap peluang pasar.

**Contoh skenario rekaman:**

| # | Aksi | Yang disebut |
|---|---|---|
| 1 | Biarkan form default | "Kondisi awal: **18,2% — Menengah**" |
| 2 | Tambah kelengkapan konten (screenshot, trailer, achievements) + pilih tag populer | "Skor naik ke …% — zona …" *(sebutkan angka aktual di layar)* |
| 3 | Kurangi atribut / harga tidak wajar | "Skor turun — zona …" |

---

## Scene 5 — Penutup (9:10–9:50)

**[VISUAL: layar penutup — judul + identitas + tautan Colab & repo]**

> Yang perlu saya tekankan jujur: prediksi ini adalah **estimasi peluang, bukan
> jaminan** — dataset tidak memuat budget marketing atau wishlist. Untuk pengembangan
> selanjutnya, saya rencanakan sentimen ulasan, model XGBoost atau LightGBM dengan
> Optuna, tren genre per tahun, dan dashboard untuk publisher.
>
> Itulah **GamePulse** — CRISP-DM, Gradient Boosting, dan web app VueJS. Terima kasih,
> silakan kalau ada pertanyaan.

---

### Lampiran cepat

- **Angka metrik** mengikuti notebook Colab (ekspor PDF) — konsisten dengan tabel di slide 7.
- **Skor default terverifikasi:** 18,2% — Menengah (ukuran layar 1440×900, model `model.json` repo).
- **Tautan:** Colab — `colab.research.google.com/drive/1OhUNoMsweYqbERVW3nKjyDFpe0bEseof` · Repo — `github.com/izaza97/GamePulse`
