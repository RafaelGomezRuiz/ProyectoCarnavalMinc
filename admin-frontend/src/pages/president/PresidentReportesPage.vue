<template>
  <div class="space-y-5">
    <div class="panel-surface p-5">
      <div class="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p class="text-xs uppercase tracking-[0.16em] text-slate-500">Presidencia del jurado</p>
          <h2 class="text-xl font-semibold text-slate-900">Reportes de resultados</h2>
          <p class="mt-1 text-sm text-slate-600">Consulta los resultados finales que ya incluyen los desempates definidos.</p>
        </div>

        <div class="flex flex-col gap-2 sm:flex-row sm:items-center">
          <select
            v-model.number="categoryId"
            class="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-700 focus:ring-4 focus:ring-blue-100"
          >
            <option :value="0">Todas las categorías</option>
            <option v-for="c in categories" :key="c.id" :value="c.id">
              {{ c.name }} {{ c.is_closed ? "(cerrada)" : "(abierta)" }}
            </option>
          </select>

          <button class="rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white shadow-sm" @click="reload">
            Ver reporte
          </button>

          <button
            class="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 disabled:opacity-50"
            :disabled="!ranking.length"
            @click="exportCSV"
          >
            Exportar CSV
          </button>
        </div>
      </div>
    </div>

    <div v-if="loading" class="panel-surface p-4 text-sm text-slate-600">Cargando reporte...</div>
    <div v-else-if="error" class="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{{ error }}</div>
    <div v-else-if="!ranking.length" class="panel-surface p-5 text-sm text-slate-600">No hay resultados disponibles para este filtro.</div>

    <template v-else>
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div class="panel-surface p-4">
          <p class="text-xs uppercase tracking-[0.14em] text-slate-500">Comparsas</p>
          <p class="mt-2 text-2xl font-semibold text-slate-900">{{ ranking.length }}</p>
        </div>
        <div class="panel-surface p-4">
          <p class="text-xs uppercase tracking-[0.14em] text-slate-500">Puntaje líder</p>
          <p class="mt-2 text-2xl font-semibold text-slate-900">{{ ranking[0]?.total_score ?? 0 }}</p>
        </div>
        <div class="panel-surface p-4">
          <p class="text-xs uppercase tracking-[0.14em] text-slate-500">Jurados reportados</p>
          <p class="mt-2 text-2xl font-semibold text-slate-900">{{ perJudge.length }}</p>
        </div>
      </div>

      <section class="table-shell">
        <div class="border-b border-slate-200 px-5 py-4">
          <h3 class="font-semibold text-slate-900">Ranking consolidado</h3>
          <p class="text-sm text-slate-600">Resultados finales visibles para presidencia.</p>
        </div>
        <div class="overflow-auto">
          <table class="w-full text-sm">
            <thead class="bg-slate-100/80 text-left text-slate-700">
              <tr>
                <th class="p-3">Lugar</th>
                <th class="p-3">#</th>
                <th class="p-3">Comparsa</th>
                <th class="p-3">Categoría</th>
                <th class="p-3">Total</th>
                <th class="p-3">Jurados</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(r, idx) in ranking" :key="`${r.category_name}-${r.troupe_id}`" class="border-t border-slate-100">
                <td class="p-3 font-semibold text-slate-900">{{ idx + 1 }}</td>
                <td class="p-3 text-slate-700">{{ r.parade_number }}</td>
                <td class="p-3 font-medium text-slate-900">{{ r.troupe_name }}</td>
                <td class="p-3 text-slate-700">{{ r.category_name || "-" }}</td>
                <td class="p-3 font-semibold text-slate-900">{{ r.total_score }}</td>
                <td class="p-3 text-slate-700">{{ r.judges_total }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section class="panel-surface p-5">
        <div class="flex items-center justify-between gap-3">
          <div>
            <h3 class="font-semibold text-slate-900">Detalle por jurado</h3>
            <p class="text-sm text-slate-600">Detalle de puntuaciones por comparsa y criterio.</p>
          </div>
          <button class="rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-700" type="button" @click="toggleAllJudges">
            {{ allExpanded ? "Contraer todo" : "Expandir todo" }}
          </button>
        </div>

        <div class="mt-4 space-y-3">
          <div v-for="j in perJudge" :key="j.judge_id" class="rounded-2xl border border-slate-200 bg-white">
            <button class="flex w-full items-center justify-between gap-3 px-4 py-3 text-left" type="button" @click="toggleJudge(j.judge_id)">
              <div>
                <p class="font-semibold text-slate-900">{{ j.judge_name }}</p>
                <p class="text-xs text-slate-500">{{ j.rows?.length || 0 }} comparsas calificadas</p>
              </div>
              <span class="text-sm font-medium text-slate-600">{{ isJudgeExpanded(j.judge_id) ? "Ocultar" : "Ver detalle" }}</span>
            </button>

            <div v-if="isJudgeExpanded(j.judge_id)" class="border-t border-slate-100 p-4">
              <div class="overflow-auto">
                <table class="min-w-[760px] w-full text-sm">
                  <thead class="bg-slate-100/80 text-left text-slate-700">
                    <tr>
                      <th class="p-2.5">Comparsa</th>
                      <th class="p-2.5">Total</th>
                      <th class="p-2.5">Detalle</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="row in j.rows" :key="row.troupe_id" class="border-t border-slate-100 align-top">
                      <td class="p-2.5 font-medium text-slate-900">{{ row.troupe_name }}</td>
                      <td class="p-2.5 font-semibold text-slate-900">{{ row.total }}</td>
                      <td class="p-2.5">
                        <div class="flex flex-wrap gap-1.5">
                          <span
                            v-for="c in row.by_criterion"
                            :key="c.criterion_id"
                            class="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs"
                          >
                            <span class="text-slate-600">{{ c.criterion_name }}</span>
                            <b class="text-slate-900">{{ c.score }}</b>
                          </span>
                        </div>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </section>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from "vue"
import http from "@/api/http"

type ReportCategory = { id: number; name: string; is_closed: boolean }

const loading = ref(false)
const error = ref("")
const categoryId = ref(0)
const categories = ref<ReportCategory[]>([])
const ranking = ref<any[]>([])
const perJudge = ref<any[]>([])
const expandedJudgeIds = ref<number[]>([])

const allExpanded = computed(() => {
  if (!perJudge.value.length) return false
  return perJudge.value.every((j) => expandedJudgeIds.value.includes(j.judge_id))
})

onMounted(async () => {
  await loadCategories()
  await reload()
})

async function loadCategories() {
  const { data } = await http.get("/judge/reports/categories")
  categories.value = data || []
}

async function reload() {
  loading.value = true
  error.value = ""
  expandedJudgeIds.value = []
  try {
    const { data } = await http.get(categoryId.value ? `/judge/reports/categories/${categoryId.value}/results` : "/judge/reports/results")
    ranking.value = data?.ranking || []
    perJudge.value = data?.per_judge || []
  } catch (e: any) {
    error.value = e?.response?.data?.message || "No se pudieron cargar los resultados."
    ranking.value = []
    perJudge.value = []
  } finally {
    loading.value = false
  }
}

function isJudgeExpanded(judgeId: number) {
  return expandedJudgeIds.value.includes(judgeId)
}

function toggleJudge(judgeId: number) {
  expandedJudgeIds.value = isJudgeExpanded(judgeId)
    ? expandedJudgeIds.value.filter((id) => id !== judgeId)
    : [...expandedJudgeIds.value, judgeId]
}

function toggleAllJudges() {
  expandedJudgeIds.value = allExpanded.value ? [] : perJudge.value.map((j) => j.judge_id)
}

function exportCSV() {
  const header = ["Lugar", "Numero", "Comparsa", "Categoria", "Total", "Jurados"]
  const lines = [header.join(",")]

  ranking.value.forEach((r: any, idx: number) => {
    lines.push([
      String(idx + 1),
      String(r.parade_number ?? ""),
      `"${String(r.troupe_name ?? "").replace(/"/g, '""')}"`,
      `"${String(r.category_name ?? "").replace(/"/g, '""')}"`,
      String(r.total_score ?? 0),
      String(r.judges_total ?? 0),
    ].join(","))
  })

  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = categoryId.value === 0 ? "reporte_resultados_presidencia_todas.csv" : `reporte_resultados_presidencia_categoria_${categoryId.value}.csv`
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}
</script>
