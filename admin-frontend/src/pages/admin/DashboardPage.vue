<template>
  <div class="space-y-5">
    <div class="panel-surface p-5">
      <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p class="text-xs uppercase tracking-[0.16em] text-slate-500">Tablero de control</p>
          <h2 class="text-xl font-semibold text-slate-900">Seguimiento de votaciones</h2>
          <p class="mt-1 text-sm text-slate-600">Estado por categoría con avance de jurados y votos registrados.</p>
        </div>
        <button
          class="rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-slate-800"
          @click="refresh"
        >
          Refrescar
        </button>
      </div>
    </div>

    <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <div class="panel-surface p-4">
        <p class="text-xs uppercase tracking-[0.14em] text-slate-500">Categorías</p>
        <p class="mt-2 text-2xl font-semibold text-slate-900">{{ totals.categories }}</p>
      </div>
      <div class="panel-surface p-4">
        <p class="text-xs uppercase tracking-[0.14em] text-slate-500">Votos registrados</p>
        <p class="mt-2 text-2xl font-semibold text-slate-900">{{ totals.votes }}</p>
      </div>
      <div class="panel-surface p-4">
        <p class="text-xs uppercase tracking-[0.14em] text-slate-500">Avance promedio</p>
        <p class="mt-2 text-2xl font-semibold text-slate-900">{{ totals.progress }}%</p>
      </div>
      <div class="panel-surface p-4">
        <p class="text-xs uppercase tracking-[0.14em] text-slate-500">Categorías cerradas</p>
        <p class="mt-2 text-2xl font-semibold text-slate-900">{{ totals.closed }}</p>
      </div>
    </div>

    <div v-if="st.loading" class="panel-surface p-4 text-sm text-slate-600">Cargando...</div>
    <div v-if="st.error" class="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{{ st.error }}</div>

    <div class="table-shell">
      <table class="w-full text-sm">
        <thead class="bg-slate-100/80 text-left text-slate-700">
          <tr>
            <th class="p-3">Categoría</th>
            <th class="p-3">Jurados</th>
            <th class="p-3">Comparsas</th>
            <th class="p-3">Votos</th>
            <th class="p-3">%</th>
            <th class="p-3">Estado</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="r in st.rows" :key="r.category_id" class="border-t border-slate-100 align-top hover:bg-slate-50/70">
            <td class="p-3">
              <div class="font-medium text-slate-900">{{ r.category_name }}</div>
            </td>
            <td class="p-3 text-slate-700">{{ r.judges_assigned }}/3</td>
            <td class="p-3 text-slate-700">{{ r.troupes }}</td>
            <td class="p-3 text-slate-700">{{ r.actual_votes }} / {{ r.expected_votes }}</td>
            <td class="p-3">
              <div class="flex min-w-[130px] items-center gap-2">
                <div class="h-2 flex-1 rounded-full bg-slate-200">
                  <div
                    class="h-2 rounded-full bg-gradient-to-r from-amber-500 to-blue-700"
                    :style="{ width: `${Math.min(r.progress_percent, 100)}%` }"
                  ></div>
                </div>
                <span class="text-xs font-medium text-slate-700">{{ r.progress_percent }}%</span>
              </div>
            </td>
            <td class="p-3">
              <span
                class="inline-flex rounded-full px-2.5 py-1 text-xs font-medium"
                :class="
                  r.is_closed
                    ? 'bg-emerald-100 text-emerald-700 ring-1 ring-emerald-200'
                    : 'bg-amber-100 text-amber-800 ring-1 ring-amber-200'
                "
              >
                {{ r.is_closed ? "Cerrada" : "Abierta" }}
              </span>
            </td>
          </tr>
          <tr v-if="!st.loading && st.rows.length === 0">
            <td class="p-5 text-slate-500" colspan="6">Sin datos.</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted } from "vue"
import { useDashboardStore } from "@/stores/dashboard"

const st = useDashboardStore()

const refresh = () => st.fetchProgress()

const totals = computed(() => {
  const rows = st.rows ?? []
  const voteCount = rows.reduce((sum, row) => sum + (row.actual_votes || 0), 0)
  const closedCount = rows.filter((row) => row.is_closed).length
  const avgProgress = rows.length
    ? Math.round(rows.reduce((sum, row) => sum + (row.progress_percent || 0), 0) / rows.length)
    : 0

  return {
    categories: rows.length,
    votes: voteCount,
    progress: avgProgress,
    closed: closedCount,
  }
})

onMounted(refresh)
</script>
