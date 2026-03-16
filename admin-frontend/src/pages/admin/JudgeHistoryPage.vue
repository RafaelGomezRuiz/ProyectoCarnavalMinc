<template>
  <div class="space-y-5">
    <section class="panel-surface p-5">
      <div class="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p class="text-xs uppercase tracking-[0.16em] text-slate-500">Seguimiento de jurados</p>
          <h2 class="text-xl font-semibold text-slate-900">Historial y progreso de votación</h2>
          <p class="mt-1 text-sm text-slate-600">Consulta quién ya votó, quién falta y el detalle de evaluaciones por jurado.</p>
        </div>
        <button class="rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white shadow-sm" @click="refreshAll">
          Refrescar
        </button>
      </div>
    </section>

    <section class="panel-surface p-5">
      <div class="flex items-center justify-between gap-3">
        <div>
          <h3 class="font-semibold text-slate-900">Estado de votación</h3>
          <p class="text-sm text-slate-600">Resumen por categoría, jurado y comparsa.</p>
        </div>
      </div>

      <div v-if="progressLoading" class="mt-4 text-sm text-slate-600">Cargando progreso...</div>
      <div v-else-if="progressError" class="mt-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
        {{ progressError }}
      </div>

      <div v-else class="mt-4 space-y-4">
        <div class="grid gap-4 xl:grid-cols-2">
          <div class="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <div class="flex items-center justify-between gap-3">
              <div>
                <p class="text-sm font-semibold text-slate-900">Categorías abiertas</p>
                <p class="text-xs text-slate-600">Categorías que todavía no han sido cerradas.</p>
              </div>
              <span class="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
                {{ openCategories.length }}
              </span>
            </div>

            <div class="mt-3 space-y-2">
              <div
                v-for="category in openCategories"
                :key="`open-${category.category_id}`"
                class="rounded-xl border border-amber-200 bg-white px-3 py-2"
              >
                <p class="text-sm font-medium text-slate-900">{{ category.category_name }}</p>
                <p class="text-xs text-slate-600">
                  Pendientes: {{ category.pending_pairs }} de {{ category.expected_pairs }}
                </p>
              </div>
              <p v-if="!openCategories.length" class="text-sm text-slate-600">No hay categorías abiertas.</p>
            </div>
          </div>

          <div class="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <div class="flex items-center justify-between gap-3">
              <div>
                <p class="text-sm font-semibold text-slate-900">Jurados con votos pendientes</p>
                <p class="text-xs text-slate-600">Identifica quién no ha terminado de votar por categoría.</p>
              </div>
              <span class="rounded-full bg-red-100 px-3 py-1 text-xs font-semibold text-red-700">
                {{ judgesWithPendingVotes.length }}
              </span>
            </div>

            <div class="mt-3 space-y-2">
              <div
                v-for="row in judgesWithPendingVotes"
                :key="`pending-${row.category_id}-${row.judge_id}`"
                class="rounded-xl border border-red-200 bg-white px-3 py-2"
              >
                <p class="text-sm font-medium text-slate-900">{{ row.judge_name }}</p>
                <p class="mt-1 text-xs text-slate-600">
                  {{ row.category_name }}:
                  {{ row.missing_troupe_names.length ? row.missing_troupe_names.join(", ") : "Ninguna" }}
                </p>
              </div>
              <p v-if="!judgesWithPendingVotes.length" class="text-sm text-slate-600">No hay jurados con votos pendientes.</p>
            </div>
          </div>
        </div>

        <div v-for="category in progressCategories" :key="category.category_id" class="rounded-2xl border border-slate-200 bg-white p-4">
          <div class="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h4 class="font-semibold text-slate-900">{{ category.category_name }}</h4>
              <p class="mt-1 text-sm text-slate-600">
                Completado: {{ category.actual_pairs }}/{{ category.expected_pairs }} | Pendientes: {{ category.pending_pairs }}
              </p>
            </div>
            <span
              class="inline-flex rounded-full px-3 py-1 text-xs font-semibold"
              :class="category.is_closed ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'"
            >
              {{ category.is_closed ? "Cerrada" : "Abierta" }}
            </span>
          </div>

          <div class="mt-4 grid gap-3 xl:grid-cols-2">
            <div class="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <p class="text-sm font-semibold text-slate-900">Jurados</p>
              <div class="mt-3 space-y-2">
                <div v-for="judge in category.judges" :key="judge.judge_id" class="rounded-xl border border-slate-200 bg-white px-3 py-2">
                  <p class="text-sm font-medium text-slate-900">
                    {{ judge.judge_name }}
                    <span v-if="judge.is_president" class="ml-2 text-xs text-amber-700">(Presidente)</span>
                  </p>
                  <p class="text-xs text-slate-600">{{ judge.judge_email }}</p>
                  <p class="mt-1 text-xs text-slate-600">
                    Votadas: {{ judge.voted_troupes }}/{{ judge.assigned_troupes }} | Pendientes: {{ judge.pending_troupes }}
                  </p>
                </div>
              </div>
            </div>

            <div class="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <p class="text-sm font-semibold text-slate-900">Comparsas pendientes</p>
              <div class="mt-3 space-y-2">
                <div v-for="troupe in category.troupes" :key="troupe.troupe_id" class="rounded-xl border border-slate-200 bg-white px-3 py-2">
                  <p class="text-sm font-medium text-slate-900">#{{ troupe.parade_number }} - {{ troupe.troupe_name }}</p>
                  <p class="mt-1 text-xs text-slate-600">
                    Pendientes:
                    {{ missingJudgeNames(category, troupe).length ? missingJudgeNames(category, troupe).join(", ") : "Ninguno" }}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div v-if="!progressCategories.length" class="text-sm text-slate-600">No hay categorías para mostrar.</div>
      </div>
    </section>

    <section class="panel-surface p-5">
      <div class="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h3 class="font-semibold text-slate-900">Historial por jurado</h3>
          <p class="text-sm text-slate-600">Detalle de evaluaciones registradas por comparsa y criterio.</p>
        </div>

        <div class="grid gap-2 sm:grid-cols-2">
          <select
            v-model.number="selectedJudgeId"
            class="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-700 focus:ring-4 focus:ring-blue-100"
          >
            <option :value="0">Todos los jurados</option>
            <option v-for="judge in judges" :key="judge.id" :value="judge.id">
              {{ judge.name }}{{ judge.is_president ? " (Presidente)" : "" }}
            </option>
          </select>

          <select
            v-model.number="selectedCategoryId"
            class="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-700 focus:ring-4 focus:ring-blue-100"
          >
            <option :value="0">Todas las categorías</option>
            <option v-for="category in categories" :key="category.id" :value="category.id">{{ category.name }}</option>
          </select>
        </div>
      </div>

      <div v-if="historyLoading" class="mt-4 text-sm text-slate-600">Cargando historial...</div>
      <div v-else-if="historyError" class="mt-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
        {{ historyError }}
      </div>

      <div v-else class="mt-4 space-y-3">
        <div v-for="row in history" :key="`${row.judge_id}-${row.troupe_id}`" class="rounded-2xl border border-slate-200 bg-white p-4">
          <div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p class="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">
                {{ row.judge_name }}<span v-if="row.is_president"> (Presidente)</span>
              </p>
              <p class="font-semibold text-slate-900">#{{ row.parade_number }} - {{ row.troupe_name }}</p>
              <p class="text-sm text-slate-600">{{ row.category_name }} | Total: {{ row.total_score }}</p>
            </div>
            <p class="text-xs text-slate-500">Última actualización: {{ formatDate(row.updated_at) }}</p>
          </div>

          <div class="mt-3 flex flex-wrap gap-2">
            <span
              v-for="criterion in row.criteria"
              :key="criterion.criterion_id"
              class="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs"
            >
              <span class="text-slate-600">{{ criterion.criterion_name }}</span>
              <b class="text-slate-900">{{ criterion.score }}</b>
            </span>
          </div>
        </div>

        <div v-if="!history.length" class="text-sm text-slate-600">No hay evaluaciones registradas para ese filtro.</div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue"
import http from "@/api/http"

type Judge = { id: number; name: string; email: string; is_president?: boolean }
type Category = { id: number; name: string }
type HistoryRow = {
  judge_id: number
  judge_name: string
  judge_email: string
  is_president?: boolean
  troupe_id: number
  troupe_name: string
  parade_number: number
  category_id: number
  category_name: string
  updated_at: string
  total_score: number
  criteria: { criterion_id: number; criterion_name: string; score: number }[]
}

type JudgeProgress = {
  judge_id: number
  judge_name: string
  judge_email: string
  is_president: boolean
  assigned_troupes: number
  voted_troupes: number
  pending_troupes: number
}

type TroupeStatus = {
  troupe_id: number
  troupe_name: string
  parade_number: number
  missing_judge_ids: number[]
}

type CategoryProgress = {
  category_id: number
  category_name: string
  is_closed: boolean
  expected_pairs: number
  actual_pairs: number
  pending_pairs: number
  judges: JudgeProgress[]
  troupes: TroupeStatus[]
}

type PendingJudgeRow = JudgeProgress & {
  category_id: number
  category_name: string
  missing_troupe_names: string[]
}

const judges = ref<Judge[]>([])
const categories = ref<Category[]>([])
const selectedJudgeId = ref(0)
const selectedCategoryId = ref(0)
const history = ref<HistoryRow[]>([])
const progressCategories = ref<CategoryProgress[]>([])
const progressLoading = ref(false)
const historyLoading = ref(false)
const progressError = ref("")
const historyError = ref("")

const openCategories = computed(() => progressCategories.value.filter((category) => !category.is_closed))

const judgesWithPendingVotes = computed<PendingJudgeRow[]>(() =>
  progressCategories.value
    .flatMap((category) =>
      category.judges
        .filter((judge) => judge.pending_troupes > 0)
        .map((judge) => ({
          ...judge,
          category_id: category.category_id,
          category_name: category.category_name,
          missing_troupe_names: category.troupes
            .filter((troupe) => troupe.missing_judge_ids.includes(judge.judge_id))
            .map((troupe) => `#${troupe.parade_number} ${troupe.troupe_name}`),
        }))
    )
    .sort((a, b) => {
      if (b.pending_troupes !== a.pending_troupes) return b.pending_troupes - a.pending_troupes
      return a.judge_name.localeCompare(b.judge_name)
    })
)

onMounted(async () => {
  await Promise.all([loadMeta(), loadProgress()])
  await loadHistory()
})

watch([selectedJudgeId, selectedCategoryId], async () => {
  await loadHistory()
})

async function refreshAll() {
  await Promise.all([loadMeta(), loadProgress(), loadHistory()])
}

async function loadMeta() {
  const [judgeRes, categoryRes] = await Promise.all([http.get("/admin/judges"), http.get("/admin/categories")])
  judges.value = (judgeRes.data || []).filter((judge: any) => String(judge.name || "").toLowerCase() !== "jonathan")
  categories.value = (categoryRes.data || []).map((item: any) => ({ id: Number(item.id), name: String(item.name || "") }))
}

async function loadProgress() {
  progressLoading.value = true
  progressError.value = ""
  try {
    const { data } = await http.get("/admin/judges/voting-progress")
    progressCategories.value = data?.categories || []
  } catch (e: any) {
    progressError.value = e?.response?.data?.message || "No se pudo cargar el progreso de votación."
  } finally {
    progressLoading.value = false
  }
}

async function loadHistory(showLoader = true) {
  if (showLoader) historyLoading.value = true
  historyError.value = ""
  try {
    const params = selectedCategoryId.value > 0 ? { category_id: selectedCategoryId.value } : undefined
    if (selectedJudgeId.value === 0) {
      const responses = await Promise.all(
        judges.value.map((judge) => http.get(`/admin/judges/${judge.id}/history`, { params }))
      )

      history.value = responses
        .flatMap((response, index) => {
          const judge = judges.value[index]
          const rows = response.data?.history || []
          return rows.map((row: any) => ({
            ...row,
            judge_id: judge.id,
            judge_name: judge.name,
            judge_email: judge.email,
            is_president: !!judge.is_president,
          }))
        })
        .sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime())
      return
    }

    const selectedJudge = judges.value.find((judge) => judge.id === selectedJudgeId.value) || null
    const { data } = await http.get(`/admin/judges/${selectedJudgeId.value}/history`, { params })
    history.value = (data?.history || []).map((row: any) => ({
      ...row,
      judge_id: selectedJudge?.id || selectedJudgeId.value,
      judge_name: selectedJudge?.name || "Jurado",
      judge_email: selectedJudge?.email || "",
      is_president: !!selectedJudge?.is_president,
    }))
  } catch (e: any) {
    historyError.value = e?.response?.data?.message || "No se pudo cargar el historial del jurado."
  } finally {
    if (showLoader) historyLoading.value = false
  }
}

function missingJudgeNames(category: CategoryProgress, troupe: TroupeStatus) {
  return troupe.missing_judge_ids.map((id) => {
    const found = category.judges.find((judge) => judge.judge_id === id)
    return found?.judge_name || String(id)
  })
}

function formatDate(value: string) {
  if (!value) return "-"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString()
}
</script>
