<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { predict, zoneOf } from './inference.js'

const model = ref(null)
const loadError = ref('')

// ---- input pengguna (hanya atribut yang diketahui SEBELUM rilis) ----
const price = ref(4.99)
const month = ref(6)
const win = ref(true)
const mac = ref(true)
const linux = ref(false)
const age18 = ref(false)
const achievements = ref(10)
const languages = ref(3)
const screenshots = ref(5)
const movies = ref(0)
const nTags = ref(8)
const nCats = ref(3)
const selected = reactive(new Set()) // fitur biner genre/tag/kategori

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
                'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']

// daftar chip diambil dinamis dari daftar fitur model
const genreChips = computed(() => model.value ? model.value.features.filter(f => f.startsWith('g_')) : [])
const tagChips   = computed(() => model.value ? model.value.features.filter(f => f.startsWith('t_')) : [])
const catChips   = computed(() => model.value ? model.value.features.filter(f => f.startsWith('c_')) : [])

const label = (f) => f.replace(/^[gtc]_/, '')

function toggle(f) {
  selected.has(f) ? selected.delete(f) : selected.add(f)
}

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))

/** Susun vektor fitur sesuai urutan exact model.features (sama seperti saat training). */
function buildVector() {
  const p = Number(price.value) || 0
  return model.value.features.map((name) => {
    switch (name) {
      case 'price': return clamp(p, 0, 70)
      case 'is_free': return p === 0 ? 1 : 0
      case 'platform_count': return [win.value, mac.value, linux.value].filter(Boolean).length
      case 'age18': return age18.value ? 1 : 0
      case 'log_achievements': return Math.log1p(clamp(Number(achievements.value) || 0, 0, 500))
      case 'log_languages': return Math.log1p(clamp(Number(languages.value) || 0, 0, 30))
      case 'screenshots': return clamp(Number(screenshots.value) || 0, 0, 30)
      case 'movies': return clamp(Number(movies.value) || 0, 0, 10)
      case 'n_tags': return clamp(Number(nTags.value) || 0, 0, 40)
      case 'n_cats': return clamp(Number(nCats.value) || 0, 0, 15)
      case 'month': return clamp(Number(month.value) || 1, 1, 12)
      default:
        // fitur biner g_ / t_ / c_
        return selected.has(name) ? 1 : 0
    }
  })
}

const result = computed(() => {
  if (!model.value) return null
  const p = predict(model.value, buildVector())
  return { p, score: p * 100, zone: zoneOf(model.value, p) }
})

const isSampleModel = computed(() => model.value?.source === 'synthetic-sample')
const modelSizeKB = computed(() => model.value ? Math.round(JSON.stringify(model.value).length / 1024) : 0)

onMounted(async () => {
  try {
    const res = await fetch('./model.json')
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    model.value = await res.json()
    // set default pilihan: genre Indie bila ada
    if (model.value.features.includes('g_Indie')) selected.add('g_Indie')
    if (model.value.features.includes('t_Singleplayer')) selected.add('t_Singleplayer')
    if (model.value.features.includes('c_Single-player')) selected.add('c_Single-player')
  } catch (e) {
    loadError.value = `Gagal memuat model.json — pastikan file ada di folder public/. (${e.message})`
  }
})
</script>

<template>
  <div class="page">
    <header class="hero">
      <div class="hero-badge">🎮 GamePulse</div>
      <h1>Prediksi Potensi Sukses<br />Game Indie di Steam</h1>
      <p class="hero-sub">
        Sistem pendukung keputusan untuk studio game — model Gradient Boosting hasil training
        <b>Google Colab</b> diekspor ke <b>model.json</b> dan dijalankan
        <b>100% di browser ini</b> (tanpa server, tanpa API).
      </p>
      <div class="flow">
        <span>Google Colab</span><span class="arrow">→</span>
        <span>model.json</span><span class="arrow">→</span>
        <span>Web App VueJS</span><span class="arrow">→</span>
        <span class="hl">skor peluang</span>
      </div>
    </header>

    <div v-if="loadError" class="banner error">{{ loadError }}</div>
    <div v-else-if="isSampleModel" class="banner warn">
      ⚠️ Anda sedang memakai <b>model contoh (hasil uji)</b>. Jalankan
      <code>GamePulse_Part2.ipynb</code> di Colab dengan data Kaggle asli, unduh
      <code>model.json</code>, lalu ganti file di <code>webapp/public/model.json</code>.
    </div>

    <main v-if="model" class="grid">
      <!-- ================= FORM ================= -->
      <section class="card form">
        <h2>Spesifikasi Konsep Game</h2>
        <p class="hint">Semua input adalah atribut yang diketahui <i>sebelum</i> rilis — sesuai desain anti-leakage.</p>

        <fieldset>
          <legend>Genre</legend>
          <div class="chips">
            <button v-for="f in genreChips" :key="f" class="chip"
                    :class="{ on: selected.has(f) }" @click="toggle(f)">
              {{ label(f) }}
            </button>
          </div>
        </fieldset>

        <fieldset>
          <legend>Tag</legend>
          <div class="chips">
            <button v-for="f in tagChips" :key="f" class="chip"
                    :class="{ on: selected.has(f) }" @click="toggle(f)">
              {{ label(f) }}
            </button>
          </div>
        </fieldset>

        <fieldset>
          <legend>Kategori Halaman Toko</legend>
          <div class="chips">
            <button v-for="f in catChips" :key="f" class="chip"
                    :class="{ on: selected.has(f) }" @click="toggle(f)">
              {{ label(f) }}
            </button>
          </div>
        </fieldset>

        <fieldset>
          <legend>Harga &amp; Waktu Rilis</legend>
          <div class="row">
            <label class="field">
              Harga (USD)
              <input type="number" v-model.number="price" min="0" max="70" step="0.01" />
              <span class="note">{{ Number(price) === 0 ? '✓ gratis (is_free = 1)' : 'dipotong ke 0–70 saat training' }}</span>
            </label>
            <label class="field">
              Bulan rilis
              <select v-model.number="month">
                <option v-for="(m, i) in MONTHS" :key="m" :value="i + 1">{{ m }}</option>
              </select>
            </label>
          </div>
          <div class="row platforms">
            <label><input type="checkbox" v-model="win" /> Windows</label>
            <label><input type="checkbox" v-model="mac" /> Mac</label>
            <label><input type="checkbox" v-model="linux" /> Linux</label>
            <span class="note">platform_count = {{ [win, mac, linux].filter(Boolean).length }}</span>
          </div>
        </fieldset>

        <fieldset>
          <legend>Kelengkapan Konten</legend>
          <div class="row">
            <label class="field">Achievements<input type="number" v-model.number="achievements" min="0" max="500" /></label>
            <label class="field">Jumlah bahasa<input type="number" v-model.number="languages" min="0" max="30" /></label>
            <label class="field">Screenshot<input type="number" v-model.number="screenshots" min="0" max="30" /></label>
            <label class="field">Trailer/Movies<input type="number" v-model.number="movies" min="0" max="10" /></label>
          </div>
          <div class="row">
            <label class="field">Jumlah total tag<input type="number" v-model.number="nTags" min="0" max="40" /></label>
            <label class="field">Jumlah total kategori<input type="number" v-model.number="nCats" min="0" max="15" /></label>
            <label class="check"><input type="checkbox" v-model="age18" /> Usia 18+</label>
          </div>
        </fieldset>
      </section>

      <!-- ================= HASIL ================= -->
      <aside class="side">
        <section class="card result">
          <h2>Peluang Sukses</h2>
          <div class="gauge-wrap">
            <div class="score" :style="{ color: result.zone.color }">
              {{ result.score.toFixed(1) }}<span class="pct">%</span>
            </div>
            <div class="badge" :style="{ background: result.zone.color }">{{ result.zone.label }}</div>
          </div>

          <div class="gauge">
            <div class="gauge-fill" :style="{ width: result.score + '%', background: result.zone.color }"></div>
            <div class="marker warn" :style="{ left: (model.warn * 100) + '%' }" title="ambang WARN"></div>
            <div class="marker good" :style="{ left: (model.good * 100) + '%' }" title="ambang GOOD"></div>
          </div>
          <div class="gauge-legend">
            <span>Risiko</span>
            <span>Menengah ≥ {{ (model.warn * 100).toFixed(0) }}%</span>
            <span>Tinggi ≥ {{ (model.good * 100).toFixed(0) }}%</span>
          </div>

          <p class="desc">{{ result.zone.desc }}</p>

          <div class="threshold-note">
            Ambang dihitung dari <b>data latih</b> (persentil 25 &amp; 60) — kalibrasi Part 2,
            sehingga evaluasi pada data uji tetap bersih.
          </div>
        </section>

        <section class="card tips">
          <h2>💡 Insight dari Data Historis</h2>
          <ul>
            <li><b>Kelengkapan halaman toko</b> (jumlah tag &amp; kategori, screenshot) termasuk fitur terpenting — perkuat sebelum rilis.</li>
            <li>Tag <b>Multiplayer</b> &amp; <b>Horror</b> diasosiasikan dengan tingkat sukses di atas rata-rata pasar.</li>
            <li>Game <b>gratis</b> punya pola sukses berbeda — pertimbangkan strategi monetisasi terpisah.</li>
            <li class="muted">Catatan: fitur <i>Steam Trading Cards</i> adalah proxy popularitas (game yang sudah ramai otomatis mengaktifkannya) — bukan target manipulasi.</li>
          </ul>
        </section>

        <section class="card meta">
          <h2>Model</h2>
          <div class="meta-grid">
            <div><span>Algoritma</span><b>Gradient Boosting (tuned)</b></div>
            <div><span>Pohon</span><b>{{ model.trees.length }}</b></div>
            <div><span>Ukuran JSON</span><b>± {{ modelSizeKB }} KB</b></div>
            <div><span>Target label</span><b>≥ {{ (model.target_owners / 1000) }} ribu owner</b></div>
          </div>
          <details v-if="model.tuned_params">
            <summary>Hyperparameter hasil tuning</summary>
            <pre>{{ JSON.stringify(model.tuned_params, null, 2) }}</pre>
          </details>
        </section>
      </aside>
    </main>

    <div v-else-if="!loadError" class="loading">Memuat model…</div>

    <footer class="foot">
      GamePulse · Tugas Besar Machine Learning · Prediksi = estimasi peluang, bukan jaminan kesuksesan ·
      Training: <a href="https://colab.research.google.com/drive/1OhUNoMsweYqbERVW3nKjyDFpe0bEseof" target="_blank" rel="noopener">Google Colab</a>
    </footer>
  </div>
</template>

<style scoped>
.page {
  max-width: 1100px;
  margin: 0 auto;
  padding: 32px 20px 48px;
  font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
  color: #e5e7eb;
}

.hero { text-align: center; margin-bottom: 28px; }
.hero-badge { display: inline-block; font-size: 14px; font-weight: 700; letter-spacing: 2px;
  background: #1f2937; border: 1px solid #374151; padding: 6px 16px; border-radius: 999px; }
.hero h1 { font-size: clamp(26px, 4vw, 40px); margin: 14px 0 10px; line-height: 1.2;
  background: linear-gradient(90deg, #60a5fa, #a78bfa); -webkit-background-clip: text; background-clip: text; color: transparent; }
.hero-sub { color: #9ca3af; max-width: 720px; margin: 0 auto; line-height: 1.6; }
.flow { display: flex; gap: 8px; justify-content: center; align-items: center; flex-wrap: wrap;
  margin-top: 16px; font-size: 13px; color: #d1d5db; }
.flow span { background: #111827; border: 1px solid #374151; padding: 5px 12px; border-radius: 8px; }
.flow .arrow { background: none; border: none; color: #6b7280; }
.flow .hl { border-color: #3b82f6; color: #93c5fd; }

.banner { border-radius: 10px; padding: 12px 16px; margin-bottom: 20px; font-size: 14px; line-height: 1.6; }
.banner.warn { background: #422006; border: 1px solid #b45309; color: #fcd34d; }
.banner.error { background: #450a0a; border: 1px solid #b91c1c; color: #fca5a5; }
.banner code { background: rgba(0,0,0,.35); padding: 1px 6px; border-radius: 4px; }

.grid { display: grid; grid-template-columns: 1.4fr 1fr; gap: 20px; align-items: start; }
@media (max-width: 860px) { .grid { grid-template-columns: 1fr; } }

.card { background: #0f172a; border: 1px solid #1e293b; border-radius: 14px; padding: 20px 22px; }
.card h2 { font-size: 15px; text-transform: uppercase; letter-spacing: 1px; color: #93c5fd; margin: 0 0 6px; }
.hint { font-size: 12.5px; color: #64748b; margin: 0 0 14px; }

fieldset { border: 1px solid #1e293b; border-radius: 10px; margin: 0 0 14px; padding: 10px 12px 12px; }
legend { font-size: 12px; color: #94a3b8; padding: 0 6px; font-weight: 600; }

.chips { display: flex; flex-wrap: wrap; gap: 7px; }
.chip { font-size: 12.5px; padding: 5px 11px; border-radius: 999px; border: 1px solid #334155;
  background: #1e293b; color: #cbd5e1; cursor: pointer; transition: all .15s; }
.chip:hover { border-color: #3b82f6; }
.chip.on { background: #1d4ed8; border-color: #3b82f6; color: #fff; font-weight: 600; }

.row { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 8px; }
.field { display: flex; flex-direction: column; gap: 4px; font-size: 12.5px; color: #94a3b8; flex: 1; min-width: 110px; }
.field input, .field select { background: #111827; border: 1px solid #334155; color: #e5e7eb;
  border-radius: 8px; padding: 8px 10px; font-size: 14px; }
.field input:focus, .field select:focus { outline: 2px solid #3b82f655; border-color: #3b82f6; }
.note { font-size: 11px; color: #64748b; }
.platforms { align-items: center; gap: 16px; font-size: 13.5px; color: #cbd5e1; }
.platforms label { display: flex; gap: 6px; align-items: center; }
.check { display: flex; gap: 6px; align-items: center; font-size: 13px; color: #cbd5e1; align-self: flex-end; padding-bottom: 8px; }

.side { display: flex; flex-direction: column; gap: 16px; position: sticky; top: 16px; }
@media (max-width: 860px) { .side { position: static; } }

.gauge-wrap { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin: 10px 0 6px; }
.score { font-size: 54px; font-weight: 800; line-height: 1; font-variant-numeric: tabular-nums; }
.pct { font-size: 22px; margin-left: 2px; }
.badge { color: #fff; font-weight: 700; font-size: 13px; padding: 7px 14px; border-radius: 999px; white-space: nowrap; }

.gauge { position: relative; height: 14px; background: #1e293b; border-radius: 999px; overflow: hidden; margin-top: 10px; }
.gauge-fill { height: 100%; border-radius: 999px; transition: width .35s ease; }
.marker { position: absolute; top: 0; bottom: 0; width: 2px; background: #f8fafc; opacity: .75; }
.marker.warn { background: #fbbf24; }
.marker.good { background: #4ade80; }
.gauge-legend { display: flex; justify-content: space-between; font-size: 10.5px; color: #64748b; margin-top: 5px; }

.desc { font-size: 13.5px; line-height: 1.65; color: #cbd5e1; margin: 14px 0 10px; }
.threshold-note { font-size: 11.5px; color: #64748b; background: #111827; border-radius: 8px; padding: 9px 11px; line-height: 1.55; }

.tips ul { margin: 8px 0 0; padding-left: 18px; font-size: 13px; line-height: 1.7; color: #cbd5e1; }
.tips li { margin-bottom: 6px; }
.tips .muted { color: #64748b; font-size: 12px; }

.meta-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 8px; }
.meta-grid div { background: #111827; border-radius: 8px; padding: 8px 10px; }
.meta-grid span { display: block; font-size: 10.5px; color: #64748b; text-transform: uppercase; letter-spacing: .5px; }
.meta-grid b { font-size: 13.5px; color: #e5e7eb; }
details { margin-top: 10px; font-size: 12.5px; color: #94a3b8; }
details pre { background: #111827; padding: 10px; border-radius: 8px; overflow: auto; font-size: 11.5px; color: #93c5fd; }

.loading { text-align: center; color: #64748b; padding: 60px 0; font-size: 15px; }
.foot { text-align: center; font-size: 12px; color: #475569; margin-top: 34px; line-height: 1.7; }
.foot a { color: #60a5fa; }
</style>
