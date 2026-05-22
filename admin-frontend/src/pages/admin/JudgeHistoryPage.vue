<template>
  <div class="space-y-8 w-full">
    
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5">
      <div>
        <p class="text-[10px] font-bold uppercase tracking-widest text-[#6F42C1]">Seguimiento de jurados</p>
        <h2 class="text-xl font-bold text-slate-800 tracking-tight mt-0.5">Historial y progreso de votación</h2>
        <p class="text-sm text-slate-500 mt-1">Consulta quién ya votó, quién falta y el detalle de evaluaciones por jurado.</p>
      </div>
      <button 
        class="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 focus:ring-2 focus:ring-slate-200 flex-shrink-0" 
        @click="refreshAll"
      >
        Refrescar
      </button>
    </div>

    <section class="space-y-4">
      <div class="border-l-4 border-[#6F42C1] pl-3">
        <h3 class="text-base font-bold text-slate-800">Estado de votación</h3>
        <p class="text-xs text-slate-500 mt-0.5">Resumen por categoría, jurado y comparsa.</p>
      </div>

      <div v-if="progressLoading" class="flex items-center gap-2 text-sm font-medium text-slate-500">
        <span class="animate-pulse h-2 w-2 rounded-full bg-[#007BFF]"></span> Cargando progreso...
      </div>
      <div v-else-if="progressError" class="rounded-lg border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-600">
        {{ progressError }}
      </div>

      <div v-else class="space-y-6">
        <div class="grid gap-6 xl:grid-cols-2">
          <div class="rounded-xl border border-slate-200 bg-slate-50/50 p-5 shadow-sm">
            <div class="flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <p class="text-sm font-bold text-slate-800">Categorías abiertas</p>
                <p class="text-xs text-slate-400 mt-0.5">Categorías que todavía no han sido cerradas.</p>
              </div>
              <span class="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-700">
                {{ openCategories.length }}
              </span>
            </div>

            <div class="mt-4 space-y-2 max-h-[220px] overflow-y-auto pr-1 custom-scrollbar">
              <div
                v-for="category in openCategories"
                :key="`open-${category.category_id}`"
                class="rounded-lg border border-amber-100 bg-white px-4 py-3 shadow-inner-sm"
              >
                <p class="text-sm font-semibold text-slate-800">{{ category.category_name }}</p>
                <p class="text-xs text-slate-500 mt-1">
                  Pendientes: <span class="font-bold text-amber-600">{{ category.pending_pairs }}</span> de {{ category.expected_pairs }}
                </p>
              </div>
              <p v-if="!openCategories.length" class="text-xs text-slate-400 italic">No hay categorías abiertas.</p>
            </div>
          </div>

          <div class="rounded-xl border border-slate-200 bg-slate-50/50 p-5 shadow-sm">
            <div class="flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <p class="text-sm font-bold text-slate-800">Jurados con votos pendientes</p>
                <p class="text-xs text-slate-400 mt-0.5">Identifica quién no ha terminado de votar por categoría.</p>
              </div>
              <span class="rounded-full bg-red-100 px-2.5 py-1 text-xs font-bold text-red-700">
                {{ judgesWithPendingVotes.length }}
              </span>
            </div>

            <div class="mt-4 space-y-2 max-h-[220px] overflow-y-auto pr-1 custom-scrollbar">
              <div
                v-for="row in judgesWithPendingVotes"
                :key="`pending-${row.category_id}-${row.judge_id}`"
                class="rounded-lg border border-red-100 bg-white px-4 py-3"
              >
                <p class="text-sm font-semibold text-slate-800">{{ row.judge_name }}</p>
                <p class="mt-1 text-xs text-slate-500 leading-relaxed">
                  <span class="font-medium text-slate-700">{{ row.category_name }}:</span>
                  {{ row.missing_troupe_names.length ? row.missing_troupe_names.join(", ") : "Ninguna" }}
                </p>
              </div>
              <p v-if="!judgesWithPendingVotes.length" class="text-xs text-slate-400 italic">No hay jurados con votos pendientes.</p>
            </div>
          </div>
        </div>

        <div v-for="category in progressCategories" :key="category.category_id" class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-3">
            <div>
              <h4 class="font-bold text-slate-800 text-base leading-tight">{{ category.category_name }}</h4>
              <p class="mt-1 text-xs text-slate-500 font-medium">
                Completado: <span class="text-[#007BFF]">{{ category.actual_pairs }}</span>/{{ category.expected_pairs }} | Pendientes: <span class="text-red-500">{{ category.pending_pairs }}</span>
              </p>
            </div>
            <span
              class="inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider self-start sm:self-center"
              :class="category.is_closed ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'"
            >
              {{ category.is_closed ? "Cerrada" : "Abierta" }}
            </span>
          </div>

          <div class="mt-4 grid gap-4 xl:grid-cols-2 items-stretch">
            
            <div class="rounded-lg border border-slate-100 bg-slate-50/50 p-4 flex flex-col">
              <p class="text-xs font-bold uppercase tracking-wider text-slate-400 border-b border-slate-200/60 pb-2">Detalle Jurados</p>
              
              <div class="space-y-2 mt-3 flex-1">
                <div v-for="judge in category.judges" :key="judge.judge_id" class="rounded-lg border border-slate-100 bg-white px-3 py-2.5 shadow-sm">
                  <p class="text-sm font-semibold text-slate-800">
                    {{ judge.judge_name }}
                    <span v-if="judge.is_president" class="ml-1.5 inline-flex rounded bg-amber-100 px-1.5 py-0.5 text-[9px] font-bold uppercase text-amber-800">Presidente</span>
                  </p>
                  <p class="text-xs text-slate-400 mt-0.5 font-mono">{{ judge.judge_email }}</p>
                  <p class="mt-1.5 text-xs text-slate-600 font-medium">
                    Votadas: <span class="text-emerald-600">{{ judge.voted_troupes }}</span>/{{ judge.assigned_troupes }} | Pendientes: <span :class="judge.pending_troupes > 0 ? 'text-red-500 font-bold' : 'text-slate-400'">{{ judge.pending_troupes }}</span>
                  </p>
                </div>
              </div>
            </div>

            <div class="rounded-lg border border-slate-100 bg-slate-50/50 p-4 flex flex-col">
              <p class="text-xs font-bold uppercase tracking-wider text-slate-400 border-b border-slate-200/60 pb-2">Comparsas Pendientes</p>
              
              <div class="mt-3 flex-1 flex flex-col">
                <div class="space-y-2 flex-1 min-h-[200px] max-h-[340px] overflow-y-auto pr-1 custom-scrollbar">
                  <div v-for="troupe in category.troupes" :key="troupe.troupe_id" class="rounded-lg border border-slate-100 bg-white px-3 py-2.5 shadow-sm">
                    <p class="text-sm font-semibold text-slate-800"><span class="text-[#007BFF]">#{{ troupe.parade_number }}</span> - {{ troupe.troupe_name }}</p>
                    <p class="mt-1.5 text-xs text-slate-500 leading-normal">
                      <span class="font-medium text-slate-400">Falta por votar:</span> 
                      {{ missingJudgeNames(category, troupe).length ? missingJudgeNames(category, troupe).join(", ") : "Ninguno" }}
                    </p>
                  </div>
                  <div v-if="!category.troupes.length" class="text-xs text-slate-400 italic py-2">Ninguna comparsa pendiente en esta categoría.</div>
                </div>
              </div>
            </div>

          </div>
        </div>
        <div v-if="!progressCategories.length" class="text-sm text-slate-500 font-medium text-center py-4">No hay categorías para mostrar.</div>
      </div>
    </section>

    <section class="space-y-4 pt-4 border-t border-slate-100">
      <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div class="border-l-4 border-[#007BFF] pl-3">
          <h3 class="text-base font-bold text-slate-800">Historial por jurado</h3>
          <p class="text-xs text-slate-500 mt-0.5">Detalle de evaluaciones registradas por comparsa y criterio.</p>
        </div>

        <div class="grid gap-3 sm:grid-cols-2 w-full sm:w-auto">
          <select
            v-model.number="selectedJudgeId"
            class="w-full sm:w-56 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 outline-none transition focus:border-[#6F42C1] focus:ring-2 focus:ring-[#6F42C1]/20"
          >
            <option :value="0">Todos los jurados</option>
            <option v-for="judge in judges" :key="judge.id" :value="judge.id">
              {{ judge.name }}{{ judge.is_president ? " (Presidente)" : "" }}
            </option>
          </select>

          <select
            v-model.number="selectedCategoryId"
            class="w-full sm:w-56 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 outline-none transition focus:border-[#6F42C1] focus:ring-2 focus:ring-[#6F42C1]/20"
          >
            <option :value="0">Todas las categorías</option>
            <option v-for="category in categories" :key="category.id" :value="category.id">{{ category.name }}</option>
          </select>
        </div>
      </div>

      <div v-if="historyLoading" class="flex items-center gap-2 text-sm font-medium text-slate-500">
        <span class="animate-pulse h-2 w-2 rounded-full bg-[#007BFF]"></span> Cargando historial...
      </div>
      <div v-else-if="historyError" class="rounded-lg border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-600">
        {{ historyError }}
      </div>

      <div v-else class="space-y-4">
        <div v-for="row in history" :key="`${row.judge_id}-${row.troupe_id}`" class="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm transition hover:border-slate-300">
          <div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between border-b border-slate-100 pb-3">
            <div>
              <p class="text-xs font-bold uppercase tracking-wider text-slate-400">
                {{ row.judge_name }}<span v-if="row.is_president" class="text-amber-600"> (Presidente)</span>
              </p>
              <h4 class="font-bold text-slate-900 text-base mt-0.5"><span class="text-[#007BFF]">#{{ row.parade_number }}</span> - {{ row.troupe_name }}</h4>
              <p class="text-xs font-semibold text-slate-500 mt-1">
                {{ row.category_name }} | Total: <span class="text-[#6F42C1] text-sm font-extrabold">{{ row.total_score }}</span>
              </p>
            </div>
            <p class="text-[11px] font-medium text-slate-400 bg-slate-50 px-2.5 py-1 rounded border border-slate-100 self-start sm:self-auto">
              Actualizado: {{ formatDate(row.updated_at) }}
            </p>
          </div>

          <div class="mt-4">
            <p class="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">Desglose de criterios</p>
            <div class="flex flex-wrap gap-2">
              <span
                v-for="criterion in row.criteria"
                :key="criterion.criterion_id"
                class="inline-flex items-center gap-2 rounded-lg bg-slate-50 border border-slate-100 px-3 py-1.5 text-xs"
              >
                <span class="text-slate-500 font-medium">{{ criterion.criterion_name }}</span>
                <span class="rounded bg-slate-200/70 px-1.5 py-0.5 font-bold text-slate-800">{{ criterion.score }}</span>
              </span>
            </div>
          </div>
        </div>

        <div v-if="!history.length" class="text-sm text-slate-500 font-medium text-center py-6 bg-slate-50/50 rounded-xl border border-dashed border-slate-200">
          No hay evaluaciones registradas para ese filtro.
        </div>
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

<style scoped>
.custom-scrollbar::-webkit-scrollbar {
  width: 4px;
}
.custom-scrollbar::-webkit-scrollbar-track {
  background: transparent;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background-color: #cbd5e1;
  border-radius: 10px;
}
</style>