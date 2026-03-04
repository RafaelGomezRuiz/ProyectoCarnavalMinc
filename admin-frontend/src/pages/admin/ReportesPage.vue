<template>
  <div class="space-y-5">
    <div class="panel-surface p-5">
      <div class="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p class="text-xs uppercase tracking-[0.16em] text-slate-500">Reporte institucional</p>
          <h2 class="text-xl font-semibold text-slate-900">Resultados por categoría</h2>
          <p class="mt-1 text-sm text-slate-600">
            Consulta ranking consolidado, detalle por jurado y exportación en CSV.
          </p>
        </div>

        <div class="flex flex-col gap-2 sm:flex-row sm:items-center">
          <select
            v-model.number="categoryId"
            class="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-700 focus:ring-4 focus:ring-blue-100"
          >
            <option :value="0">Seleccione categoría</option>
            <option v-for="c in categories.items" :key="c.id" :value="c.id">
              {{ c.name }} {{ c.is_closed ? "(cerrada)" : "(abierta)" }}
            </option>
          </select>

          <button
            class="rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white shadow-sm disabled:opacity-50"
            :disabled="!categoryId"
            @click="reload"
          >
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

      <div class="mt-4 flex flex-wrap items-center gap-3 text-sm">
        <span v-if="selectedCategory" class="rounded-full bg-blue-100 px-3 py-1 font-medium text-blue-800">
          {{ selectedCategory.name }}
        </span>
        <span v-if="st.category" class="rounded-full px-3 py-1 font-medium" :class="st.category.is_closed ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'">
          {{ st.category.is_closed ? "Categoría cerrada" : "Categoría abierta" }}
        </span>
      </div>
    </div>

    <div v-if="st.loading" class="panel-surface p-4 text-sm text-slate-600">Cargando reporte...</div>
    <div v-if="st.error" class="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{{ st.error }}</div>

    <template v-if="ranking.length">
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div class="panel-surface p-4">
          <p class="text-xs uppercase tracking-[0.14em] text-slate-500">Comparsas rankeadas</p>
          <p class="mt-2 text-2xl font-semibold text-slate-900">{{ summary.totalTroupes }}</p>
        </div>
        <div class="panel-surface p-4">
          <p class="text-xs uppercase tracking-[0.14em] text-slate-500">Puntaje líder</p>
          <p class="mt-2 text-2xl font-semibold text-slate-900">{{ summary.topScore }}</p>
        </div>
        <div class="panel-surface p-4">
          <p class="text-xs uppercase tracking-[0.14em] text-slate-500">Promedio ranking</p>
          <p class="mt-2 text-2xl font-semibold text-slate-900">{{ summary.avgScore }}</p>
        </div>
        <div class="panel-surface p-4">
          <p class="text-xs uppercase tracking-[0.14em] text-slate-500">Jurados reportados</p>
          <p class="mt-2 text-2xl font-semibold text-slate-900">{{ perJudge.length }}</p>
        </div>
      </div>

      <div class="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <section class="panel-surface p-5 xl:col-span-5">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-xs uppercase tracking-[0.14em] text-slate-500">Podio</p>
              <h3 class="text-lg font-semibold text-slate-900">Primeros lugares</h3>
            </div>
          </div>

          <div class="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3 sm:items-end">
            <div
              v-for="slot in podiumSlots"
              :key="slot.label"
              class="rounded-2xl border p-4 text-center"
              :class="slot.cardClass"
            >
              <p class="text-xs font-semibold uppercase tracking-[0.14em]" :class="slot.textClass">{{ slot.label }}</p>
              <div v-if="slot.item" class="mt-3">
                <p class="text-sm text-slate-500">#{{ slot.item.parade_number }}</p>
                <p class="mt-1 line-clamp-2 min-h-[2.5rem] text-sm font-semibold text-slate-900">{{ slot.item.troupe_name }}</p>
                <p class="mt-2 text-xl font-bold text-slate-900">{{ slot.item.total_score }}</p>
              </div>
              <p v-else class="mt-3 text-sm text-slate-500">Sin datos</p>
            </div>
          </div>

          <div class="mt-6">
            <p class="text-xs uppercase tracking-[0.14em] text-slate-500">Resumen gráfico</p>
            <div class="mt-3 space-y-3">
              <div v-for="r in topBars" :key="r.troupe_id" class="space-y-1">
                <div class="flex items-center justify-between text-sm">
                  <span class="truncate text-slate-700">{{ r.troupe_name }}</span>
                  <span class="font-semibold text-slate-900">{{ r.total_score }}</span>
                </div>
                <div class="h-2 rounded-full bg-slate-200">
                  <div
                    class="h-2 rounded-full bg-gradient-to-r from-amber-500 to-blue-700"
                    :style="{ width: `${barWidth(r.total_score)}%` }"
                  ></div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section class="table-shell xl:col-span-7">
          <div class="border-b border-slate-200 px-5 py-4">
            <h3 class="font-semibold text-slate-900">Ranking consolidado</h3>
            <p class="text-sm text-slate-600">Suma de puntuaciones registradas por jurados.</p>
          </div>
          <div class="overflow-auto">
            <table class="w-full text-sm">
              <thead class="bg-slate-100/80 text-left text-slate-700">
                <tr>
                  <th class="p-3">Lugar</th>
                  <th class="p-3">#</th>
                  <th class="p-3">Comparsa</th>
                  <th class="p-3">Total</th>
                  <th class="p-3">Jurados</th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="(r, idx) in ranking"
                  :key="r.troupe_id"
                  class="border-t border-slate-100 hover:bg-slate-50/70"
                >
                  <td class="p-3">
                    <span
                      class="inline-flex min-w-16 items-center justify-center rounded-full px-2.5 py-1 text-xs font-semibold"
                      :class="rankBadgeClass(idx)"
                    >
                      {{ idx + 1 }}
                    </span>
                  </td>
                  <td class="p-3 text-slate-700">{{ r.parade_number }}</td>
                  <td class="p-3 font-medium text-slate-900">{{ r.troupe_name }}</td>
                  <td class="p-3 font-semibold text-slate-900">{{ r.total_score }}</td>
                  <td class="p-3 text-slate-700">{{ r.judges_total }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <section class="panel-surface p-5">
        <div class="flex items-center justify-between gap-3">
          <div>
            <h3 class="font-semibold text-slate-900">Detalle por jurado</h3>
            <p class="text-sm text-slate-600">Transparencia de calificaciones por comparsa y criterio.</p>
          </div>
          <button class="rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-700" @click="toggleAllJudges">
            {{ allExpanded ? "Contraer todo" : "Expandir todo" }}
          </button>
        </div>

        <div class="mt-4 space-y-3">
          <div v-for="j in perJudge" :key="j.judge_id" class="rounded-2xl border border-slate-200 bg-white">
            <button
              class="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
              @click="toggleJudge(j.judge_id)"
              type="button"
            >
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

    <div
      v-if="categoryId && !st.loading && !ranking.length && !st.error"
      class="panel-surface p-5 text-sm text-slate-600"
    >
      No hay resultados para esta categoría todavía.
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from "vue"
import { useCategoriesStore } from "@/stores/categories"
import { useResultsStore } from "@/stores/results"

const categories = useCategoriesStore()
const st = useResultsStore()

const categoryId = ref<number>(0)
const expandedJudgeIds = ref<number[]>([])

onMounted(async () => {
  await categories.fetchAll()
})

const ranking = computed<any[]>(() => st.ranking || [])
const perJudge = computed<any[]>(() => st.perJudge || [])
const selectedCategory = computed(() => categories.items.find((c) => c.id === categoryId.value) || null)

const summary = computed(() => {
  const rows = ranking.value
  const total = rows.reduce((acc, r) => acc + Number(r.total_score || 0), 0)
  return {
    totalTroupes: rows.length,
    topScore: rows[0]?.total_score ?? 0,
    avgScore: rows.length ? Math.round((total / rows.length) * 100) / 100 : 0,
  }
})

const maxScore = computed(() => {
  const max = Math.max(...ranking.value.map((r) => Number(r.total_score || 0)), 0)
  return max || 1
})

const podiumSlots = computed(() => {
  const first = ranking.value[0]
  const second = ranking.value[1]
  const third = ranking.value[2]
  return [
    { label: "2do lugar", item: second, cardClass: "border-slate-200 bg-slate-50", textClass: "text-slate-600" },
    { label: "1er lugar", item: first, cardClass: "border-amber-200 bg-amber-50", textClass: "text-amber-700" },
    { label: "3er lugar", item: third, cardClass: "border-orange-200 bg-orange-50", textClass: "text-orange-700" },
  ]
})

const topBars = computed(() => ranking.value.slice(0, 8))

const allExpanded = computed(() => {
  if (!perJudge.value.length) return false
  return perJudge.value.every((j) => expandedJudgeIds.value.includes(j.judge_id))
})

function barWidth(score: number) {
  return Math.max(4, Math.round((Number(score || 0) / maxScore.value) * 100))
}

function rankBadgeClass(idx: number) {
  if (idx === 0) return "bg-amber-100 text-amber-800"
  if (idx === 1) return "bg-slate-200 text-slate-700"
  if (idx === 2) return "bg-orange-100 text-orange-800"
  return "bg-slate-100 text-slate-700"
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

async function reload() {
  if (!categoryId.value) return
  expandedJudgeIds.value = []
  await st.fetchCategoryResults(categoryId.value)
}

function exportCSV() {
  const rows = ranking.value
  if (!rows.length) return

  const header = ["Lugar", "Numero", "Comparsa", "Total", "Jurados"]
  const lines = [header.join(",")]

  rows.forEach((r: any, idx: number) => {
    const line = [
      String(idx + 1),
      String(r.parade_number ?? ""),
      `"${String(r.troupe_name ?? "").replace(/"/g, '""')}"`,
      String(r.total_score ?? 0),
      String(r.judges_total ?? 0),
    ]
    lines.push(line.join(","))
  })

  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = `reporte_resultados_categoria_${categoryId.value}.csv`
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}
</script>
