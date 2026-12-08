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
    loadError.value = `Gagal memuat model.json: pastikan file ada di folder public/. (${e.message})`
  }
})
</script>

<template>
  <div class="screen">
    <header class="topbar">
      <div class="container topbar-inner">
        <span class="wordmark">GamePulse</span>
        <a class="topbar-link" href="https://colab.research.google.com/drive/1OhUNoMsweYqbERVW3nKjyDFpe0bEseof" target="_blank" rel="noopener">Google Colab</a>
      </div>
    </header>

    <div class="container main-col">
      <main>
        <div v-if="loadError" class="banner error" role="alert">{{ loadError }}</div>
        <div v-else-if="isSampleModel" class="banner warn" role="status">
          Anda sedang memakai <b>model contoh (hasil uji)</b>. Jalankan
          <code>GamePulse_Part2.ipynb</code> di Colab dengan data Kaggle asli, unduh
          <code>model.json</code>, lalu ganti file di <code>webapp/public/model.json</code>.
        </div>

        <div class="screen-head">
          <h1>Prediksi Potensi Sukses<br />Game Indie di Steam</h1>
          <p class="lede">
            Sistem pendukung keputusan untuk studio game: model Gradient Boosting hasil training
            <b>Google Colab</b> diekspor ke <b>model.json</b> dan dijalankan
            <b>100% di browser ini</b> (tanpa server, tanpa API).
          </p>
          <div class="flow">
            <span class="flow-node">Google Colab</span>
            <span class="flow-arrow" aria-hidden="true">→</span>
            <span class="flow-node">model.json</span>
            <span class="flow-arrow" aria-hidden="true">→</span>
            <span class="flow-node">Web App VueJS</span>
            <span class="flow-arrow" aria-hidden="true">→</span>
            <span class="flow-node flow-out">skor peluang</span>
          </div>
        </div>

        <div v-if="model" class="workbench">
          <!-- ================= FORM ================= -->
          <section class="well form">
            <h2>Spesifikasi Konsep Game</h2>
            <p class="hint">Semua input adalah atribut yang diketahui <i>sebelum</i> rilis, sesuai desain anti-leakage.</p>

            <fieldset>
              <legend>Genre</legend>
              <div class="chips">
                <button v-for="f in genreChips" :key="f" type="button" class="chip"
                        :class="{ on: selected.has(f) }" @click="toggle(f)">
                  {{ label(f) }}
                </button>
              </div>
            </fieldset>

            <fieldset>
              <legend>Tag</legend>
              <div class="chips">
                <button v-for="f in tagChips" :key="f" type="button" class="chip"
                        :class="{ on: selected.has(f) }" @click="toggle(f)">
                  {{ label(f) }}
                </button>
              </div>
            </fieldset>

            <fieldset>
              <legend>Kategori Halaman Toko</legend>
              <div class="chips">
                <button v-for="f in catChips" :key="f" type="button" class="chip"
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
                  <span class="note">{{ Number(price) === 0 ? '✓ gratis (is_free = 1)' : 'dipotong ke 0 sampai 70 saat training' }}</span>
                </label>
                <label class="field">
                  Bulan rilis
                  <select v-model.number="month">
                    <option v-for="(m, i) in MONTHS" :key="m" :value="i + 1">{{ m }}</option>
                  </select>
                </label>
              </div>
              <div class="row platforms">
                <label class="check"><input type="checkbox" v-model="win" /> Windows</label>
                <label class="check"><input type="checkbox" v-model="mac" /> Mac</label>
                <label class="check"><input type="checkbox" v-model="linux" /> Linux</label>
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
              <div class="score-well crt">
                <div class="score" :class="'z-' + result.zone.key">
                  {{ result.score.toFixed(1) }}<span class="pct">%</span>
                </div>
                <div class="badge" :class="'z-' + result.zone.key">{{ result.zone.label }}</div>
              </div>

              <div class="gauge">
                <div class="gauge-fill" :class="'z-' + result.zone.key"
                     :style="{ transform: 'scaleX(' + (result.score / 100) + ')' }"></div>
                <div class="marker warn" :style="{ left: (model.warn * 100) + '%' }" title="ambang WARN"></div>
                <div class="marker good" :style="{ left: (model.good * 100) + '%' }" title="ambang GOOD"></div>
              </div>
              <div class="gauge-legend">
                <span>Risiko</span>
                <span>Menengah ≥ {{ (model.warn * 100).toFixed(0) }}%</span>
                <span>Tinggi ≥ {{ (model.good * 100).toFixed(0) }}%</span>
              </div>

              <p class="desc">{{ result.zone.desc }}</p>

              <p class="threshold-note">
                Ambang dihitung dari <b>data latih</b> (persentil 25 &amp; 60, kalibrasi Part 2)
                sehingga evaluasi pada data uji tetap bersih.
              </p>
            </section>

            <section class="rail-block tips">
              <h2>Insight dari Data Historis</h2>
              <ul>
                <li><b>Kelengkapan halaman toko</b> (jumlah tag &amp; kategori, screenshot) termasuk fitur terpenting: perkuat sebelum rilis.</li>
                <li>Tag <b>Multiplayer</b> &amp; <b>Horror</b> diasosiasikan dengan tingkat sukses di atas rata-rata pasar.</li>
                <li>Game <b>gratis</b> punya pola sukses berbeda: pertimbangkan strategi monetisasi terpisah.</li>
                <li class="muted">Catatan: fitur <i>Steam Trading Cards</i> adalah proxy popularitas (game yang sudah ramai otomatis mengaktifkannya), bukan target manipulasi.</li>
              </ul>
            </section>

            <section class="rail-block meta">
              <h2>Model</h2>
              <dl class="meta-grid">
                <div><dt>Algoritma</dt><dd>Gradient Boosting (tuned)</dd></div>
                <div><dt>Pohon</dt><dd class="num">{{ model.trees.length }}</dd></div>
                <div><dt>Ukuran JSON</dt><dd class="num">± {{ modelSizeKB }} KB</dd></div>
                <div><dt>Target label</dt><dd class="num">≥ {{ (model.target_owners / 1000) }} ribu owner</dd></div>
              </dl>
              <details v-if="model.tuned_params">
                <summary>Hyperparameter hasil tuning</summary>
                <pre>{{ JSON.stringify(model.tuned_params, null, 2) }}</pre>
              </details>
            </section>
          </aside>
        </div>

        <div v-else-if="!loadError" class="loading" role="status">
          <div class="skel skel-form" aria-hidden="true">
            <span></span><span></span><span></span><span></span>
          </div>
          <div class="skel skel-side" aria-hidden="true">
            <span></span><span></span>
          </div>
          <p class="loading-text">Memuat model…</p>
        </div>
      </main>
    </div>

    <footer class="foot">
      <div class="container">
        <p>GamePulse. Tugas Besar Machine Learning. Prediksi = estimasi peluang, bukan jaminan kesuksesan.</p>
      </div>
    </footer>
  </div>
</template>

<style scoped>
/* Hallmark · shape: app screen · genre: playful · theme: Arcade (deal 2/3, seed alat-prediksi-peluang-sukses-5aae·c688cab3·2026-12-08·r0) · redesign: full
 * nav: top bar, wordmark left, Colab link right · footer: one-line colophon · signature: the live gauge with its Silkscreen score · states: loading, error, sample, full · arcade: ember/grille
 * axes: dark/pixel/chromatic-ember · posture: full-palette · contrast: pass · v2.0.0 */
/* Hallmark · pre-emit critique: P4 H4 E4 S4 R4 V4 · weakest: S, a form beside a gauge is a familiar tool shape; the ember sample band, the CRT score well and the Colab pipeline tie it to this project */
/* Hallmark · reworded the "GamePulse" badge and the insight and warning openers to words · 30a names the emoji, 54 the eyebrow */
/* Hallmark · reworded em and en dashes in the title, lede, hint, price note, threshold note and zone copy to commas · 19 names the dash */
/* Hallmark · reworded the footer's middle dots to sentences and moved the Colab link into the nav · 63 names template punctuation */
/* Hallmark · dismissed 23 · the ember warn band is the theme's declared full-palette posture, one band per page */

.screen { min-height: 100dvh; display: flex; flex-direction: column; }

/* ---- shell ---- */
.topbar { border-bottom: var(--rule-hair) solid var(--color-rule); }
.topbar-inner { display: flex; align-items: center; justify-content: space-between; gap: var(--space-md); min-height: 56px; padding-block: var(--space-md); }
.wordmark { font-family: var(--font-display); font-weight: var(--display-weight); font-size: var(--text-xl); line-height: 1.05; text-transform: uppercase; letter-spacing: var(--tracking-display); color: var(--color-ink); }
.topbar-link { position: relative; font-size: var(--text-sm); font-weight: 700; color: var(--color-ink); text-decoration: underline; text-decoration-color: var(--color-accent-2); text-decoration-thickness: 2px; text-underline-offset: 0.16em; white-space: nowrap; padding-block: var(--space-xs); }
.topbar-link:hover { color: var(--color-accent-2); }
.topbar-link:active { translate: 1px 1px; }

.main-col { flex: 1; padding-block: var(--space-lg) var(--space-2xl); }

/* ---- screen head ---- */
.screen-head { margin-bottom: var(--space-xl); }
.screen-head h1 { color: var(--color-ink); text-shadow: -1.5px 0 0 var(--color-crt-r), 1.5px 0 0 var(--color-crt-c); }
.lede { font-size: var(--text-lg); line-height: 1.5; max-width: 65ch; color: var(--color-ink-2); margin-top: var(--space-md); text-wrap: pretty; }
.lede b { font-weight: 700; color: var(--color-ink); }

.flow { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-xs); margin-top: var(--space-md); }
.flow-node { font-size: var(--text-sm); font-weight: 700; color: var(--color-ink-2); background: var(--color-paper-2); border: var(--rule-hair) solid var(--color-rule); border-radius: var(--radius-card); padding: var(--space-2xs) var(--space-sm); }
.flow-out { background: var(--color-accent); border: var(--rule-bar) solid var(--color-accent-ink); color: var(--color-accent-ink); }
.flow-arrow { color: var(--color-muted); font-size: var(--text-sm); }

/* ---- banners ---- */
.banner { border-radius: var(--radius-card); padding: var(--space-md); margin-bottom: var(--space-lg); font-size: var(--text-sm); line-height: 1.55; }
.banner b { font-weight: 700; }
.banner code { font-family: var(--font-body); font-weight: 700; font-size: var(--text-xs); background: var(--color-shade); color: var(--color-accent-2); padding: 1px var(--space-xs); border-radius: var(--radius-card); }
.banner.warn { background: var(--color-accent); border: var(--rule-bar) solid var(--color-accent-ink); color: var(--color-accent-ink); }
.banner.warn code { background: color-mix(in oklab, var(--color-accent-ink) 16%, transparent); color: var(--color-accent-ink); }
.banner.error { background: var(--color-paper-2); border: var(--rule-bar) solid var(--color-error); color: var(--color-ink); }
.banner.error code { background: var(--color-shade); color: var(--color-error); }

/* ---- workbench ---- */
.workbench { display: grid; grid-template-columns: minmax(0, 7fr) minmax(0, 5fr); gap: var(--space-lg); align-items: start; }

.well { background: var(--color-paper-2); color: var(--color-ink); border-radius: var(--radius-card); padding: var(--space-lg); }
.card { background: var(--color-paper-2); color: var(--color-ink); border: var(--rule-hair) solid var(--color-rule); border-radius: var(--radius-card); padding: var(--space-lg); }

h2 { font-family: var(--font-body); font-weight: 900; font-size: var(--text-section); letter-spacing: -0.02em; line-height: 1.1; color: var(--color-ink); max-width: 30ch; text-wrap: balance; }
.hint { font-size: var(--text-sm); line-height: 1.5; color: var(--color-muted); max-width: 65ch; margin-top: var(--space-xs); margin-bottom: var(--space-md); text-wrap: pretty; }
.hint i { font-style: italic; }

/* ---- form ---- */
fieldset { border: 0; margin: 0 0 var(--space-lg); padding: 0; min-width: 0; }
fieldset:last-child { margin-bottom: 0; }
legend { font-size: var(--text-sm); font-weight: 700; color: var(--color-ink-2); padding: 0; margin-bottom: var(--space-sm); }
.chips { display: flex; flex-wrap: wrap; gap: var(--space-xs); }
.chip { position: relative; font-family: var(--font-body); font-size: var(--text-sm); font-weight: 400; line-height: 1.3; color: var(--color-ink); background: transparent; border: var(--rule-bar) solid var(--color-ink); border-radius: var(--radius-pill); padding: var(--space-xs) var(--space-sm); cursor: pointer;
  transition: translate var(--dur-micro) var(--ease-out), box-shadow var(--dur-micro) var(--ease-out), background-color var(--dur-micro) var(--ease-out), color var(--dur-micro) var(--ease-out), border-color var(--dur-micro) var(--ease-out); }
.chip::before { content: ""; position: absolute; inset: -4px; }
.chip:hover { background: var(--color-paper-3); translate: -1px -1px; box-shadow: 3px 3px 0 var(--color-accent-2); }
.chip:active { translate: 2px 2px; box-shadow: 1px 1px 0 var(--color-accent-2); }
.chip:focus-visible { outline: 2px solid var(--color-focus); outline-offset: 2px; }
.chip.on { background: var(--color-accent); border-color: var(--color-accent-ink); color: var(--color-accent-ink); font-weight: 700; box-shadow: 3px 3px 0 var(--color-accent-2); }
.chip.on:hover { background: var(--color-accent); translate: -1px -1px; box-shadow: 4px 4px 0 var(--color-accent-2); }
.chip:disabled { opacity: 0.55; cursor: not-allowed; translate: none; box-shadow: none; }

.row { display: flex; flex-wrap: wrap; gap: var(--space-sm) var(--space-md); margin-top: var(--space-sm); align-items: flex-end; }
.row:first-of-type { margin-top: 0; }
.field { display: flex; flex-direction: column; gap: var(--space-2xs); font-size: var(--text-sm); font-weight: 700; color: var(--color-ink-2); flex: 1; min-width: 140px; }
.field input, .field select { height: 36px; background: var(--color-paper); color: var(--color-ink); border: var(--rule-hair) solid var(--color-muted); border-radius: var(--radius-pill); padding: 0 var(--space-sm); font-family: var(--font-body); font-size: var(--text-md); outline: 2px solid transparent; outline-offset: -3px;
  transition: background-color var(--dur-micro) var(--ease-out), border-color var(--dur-micro) var(--ease-out); }
.field select { padding-right: var(--space-lg); }
.field input:hover, .field select:hover { background: var(--color-paper-2); }
.field input:focus-visible, .field select:focus-visible { outline-color: var(--color-focus); border-color: var(--color-ink-2); }
.field input:disabled, .field select:disabled { opacity: 0.55; cursor: not-allowed; }
.note { font-size: var(--text-xs); font-weight: 400; color: var(--color-muted); min-height: 1lh; }
.platforms { align-items: center; gap: var(--space-md); }
.check { display: flex; align-items: center; gap: var(--space-xs); min-height: 44px; font-size: var(--text-sm); font-weight: 400; color: var(--color-ink-2); cursor: pointer; }
.check input { width: 18px; height: 18px; accent-color: var(--color-accent); cursor: pointer; }

/* ---- result rail ---- */
.side { position: sticky; top: var(--space-md); display: flex; flex-direction: column; gap: var(--space-lg); }

.result h2 { margin-bottom: var(--space-sm); }
.score-well { position: relative; isolation: isolate; display: flex; align-items: center; justify-content: space-between; gap: var(--space-md); background: var(--color-paper-3); border-radius: var(--radius-card); padding: var(--space-md) var(--space-lg); }
.score-well::after { content: ""; position: absolute; inset: 0; z-index: -1; pointer-events: none; border-radius: inherit;
  background-image:
    repeating-linear-gradient(to right, color-mix(in oklab, var(--color-crt-r) 5%, transparent) 0 1px, color-mix(in oklab, var(--color-crt-g) 5%, transparent) 1px 2px, color-mix(in oklab, var(--color-crt-b) 5%, transparent) 2px 3px),
    repeating-linear-gradient(to bottom, transparent 0 2px, color-mix(in oklab, var(--color-shade) 16%, transparent) 2px 3px); }
.z-high { --zone: var(--color-accent-2); }
.z-mid { --zone: var(--color-accent); }
.z-low { --zone: var(--color-crt-r); }
.score { font-family: var(--font-outlier); font-weight: 700; font-size: 3rem; line-height: 1; font-variant-numeric: tabular-nums; letter-spacing: 0; color: var(--zone); }
.pct { font-family: var(--font-body); font-weight: 700; font-size: var(--text-lg); margin-left: var(--space-2xs); color: var(--color-ink-2); }
.badge { font-family: var(--font-body); font-weight: 700; font-size: var(--text-sm); line-height: 1.3; color: var(--color-accent-ink); background: var(--zone); border-radius: var(--radius-pill); padding: var(--space-2xs) var(--space-sm); white-space: nowrap; }

.gauge { position: relative; height: 12px; background: var(--color-paper-3); border: var(--rule-hair) solid var(--color-rule); border-radius: var(--radius-card); overflow: hidden; margin-top: var(--space-md); }
.gauge-fill { position: absolute; inset: 0; background: var(--zone); transform-origin: left center; transition: transform var(--dur-short) var(--ease-out); }
.marker { position: absolute; top: 0; bottom: 0; width: var(--rule-bar); background: var(--color-ink); z-index: 1; }
.gauge-legend { display: flex; justify-content: space-between; gap: var(--space-sm); font-size: var(--text-xs); color: var(--color-muted); margin-top: var(--space-xs); }

.desc { font-size: var(--text-md); line-height: 1.6; color: var(--color-ink-2); max-width: 65ch; margin-top: var(--space-md); text-wrap: pretty; }
.threshold-note { font-size: var(--text-xs); line-height: 1.55; color: var(--color-muted); background: var(--color-shade); border-radius: var(--radius-card); padding: var(--space-sm); margin-top: var(--space-md); }
.threshold-note b { font-weight: 700; color: var(--color-ink-2); }

/* ---- rail blocks (hairline rungs) ---- */
.rail-block { border-top: var(--rule-hair) solid var(--color-rule); padding-top: var(--space-lg); color: var(--color-ink); }
.tips ul { margin: var(--space-sm) 0 0; padding-left: var(--space-lg); font-size: var(--text-sm); line-height: 1.6; color: var(--color-ink-2); }
.tips li { margin-bottom: var(--space-xs); }
.tips li:last-child { margin-bottom: 0; }
.tips li b { font-weight: 700; color: var(--color-ink); }
.tips .muted { color: var(--color-muted); }

.meta-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--space-xs); margin: var(--space-sm) 0 0; }
.meta-grid > div { background: var(--color-shade); border-radius: var(--radius-card); padding: var(--space-sm); min-width: 0; }
.meta-grid dt { font-size: var(--text-xs); font-weight: 700; color: var(--color-muted); }
.meta-grid dd { font-size: var(--text-sm); font-weight: 400; color: var(--color-ink); margin: var(--space-3xs) 0 0; overflow-wrap: break-word; }
.meta-grid dd.num { font-variant-numeric: tabular-nums; }
details { margin-top: var(--space-md); font-size: var(--text-sm); color: var(--color-ink-2); }
summary { cursor: pointer; font-weight: 700; color: var(--color-ink-2); padding-block: var(--space-2xs); min-height: 44px; display: flex; align-items: center; }
summary:focus-visible { outline: 2px solid var(--color-focus); outline-offset: 2px; }
details pre { background: var(--color-shade); color: var(--color-ink-2); font-family: var(--font-body); font-size: var(--text-xs); line-height: 1.55; padding: var(--space-sm); margin-top: var(--space-xs); border-radius: var(--radius-card); overflow: auto; max-height: 320px; }

/* ---- loading skeleton ---- */
.loading { display: grid; grid-template-columns: minmax(0, 7fr) minmax(0, 5fr); gap: var(--space-lg); align-items: start; }
.skel { background: var(--color-paper-2); border-radius: var(--radius-card); padding: var(--space-lg); display: flex; flex-direction: column; gap: var(--space-md); }
.skel-form { min-height: 480px; }
.skel-side { min-height: 320px; }
.skel span { display: block; height: var(--space-lg); background: var(--color-paper-3); border-radius: var(--radius-card); }
.skel span:nth-child(2) { width: 72%; }
.skel span:nth-child(3) { width: 88%; }
.skel span:nth-child(4) { width: 60%; }
.loading-text { grid-column: 1 / -1; text-align: center; font-size: var(--text-sm); color: var(--color-muted); }

/* ---- footer ---- */
.foot { border-top: var(--rule-hair) solid var(--color-rule); padding-block: var(--space-lg); color: var(--color-muted); }
.foot p { font-size: var(--text-sm); line-height: 1.55; max-width: 65ch; text-wrap: pretty; }

/* ---- responsive ---- */
@media (max-width: 60rem) {
  .workbench, .loading { grid-template-columns: minmax(0, 1fr); }
  .side { position: static; }
  .skel-form { min-height: 320px; }
  .skel-side { min-height: 200px; }
}
</style>
