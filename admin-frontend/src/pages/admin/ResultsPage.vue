<template>
  <div class="space-y-4">
    <div class="flex items-center justify-between">
      <h2 class="text-lg font-semibold">Reporte de Resultados</h2>
      <div class="flex gap-2">
        <button class="px-3 py-2 rounded border" @click="exportCSV" :disabled="!ranking.length">
          Exportar CSV
        </button>
        <button class="px-3 py-2 rounded bg-gray-900 text-white" @click="reload" :disabled="!categoryId">
          Refrescar
        </button>
      </div>
    </div>

    <div class="bg-white border rounded-xl p-4 flex flex-wrap items-center gap-3">
      <div class="text-sm text-gray-600">Categoría</div>
      <select v-model.number="categoryId" class="border rounded-lg px-3 py-2">
        <option :value="0">-- Seleccionar --</option>
        <option v-for="c in categories.items" :key="c.id" :value="c.id">
          {{ c.name }} {{ c.is_closed ? "(cerrada)" : "(abierta)" }}
        </option>
      </select>

      <button class="px-3 py-2 rounded bg-gray-900 text-white" @click="reload" :disabled="!categoryId">
        Ver resultados
      </button>

      <span v-if="st.category" class="text-sm text-gray-600">
        Estado: <b>{{ st.category.is_closed ? "Cerrada" : "Abierta" }}</b>
      </span>
    </div>

    <div v-if="st.loading" class="text-gray-600">Cargando...</div>
    <div v-if="st.error" class="text-red-600 text-sm">{{ st.error }}</div>

    <!-- Ranking -->
    <div v-if="ranking.length" class="bg-white border rounded-xl overflow-hidden">
      <div class="p-4 border-b">
        <h3 class="font-semibold">Ranking por categoría</h3>
        <p class="text-sm text-gray-600">Sumatoria de los 3 jurados por comparsa.</p>
      </div>

      <table class="w-full text-sm">
        <thead class="bg-gray-100 text-left">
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
            class="border-t"
            :class="idx === 0 ? 'bg-yellow-50' : idx === 1 ? 'bg-gray-50' : idx === 2 ? 'bg-orange-50' : ''"
          >
            <td class="p-3 font-semibold">
              {{ idx + 1 }}{{ idx === 0 ? " (1er)" : idx === 1 ? " (2do)" : idx === 2 ? " (3er)" : "" }}
            </td>
            <td class="p-3">{{ r.parade_number }}</td>
            <td class="p-3 font-medium">{{ r.troupe_name }}</td>
            <td class="p-3 font-semibold">{{ r.total_score }}</td>
            <td class="p-3">{{ r.judges_total }}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Detalle por jurado -->
    <div v-if="perJudge.length" class="bg-white border rounded-xl">
      <div class="p-4 border-b">
        <h3 class="font-semibold">Detalle por jurado</h3>
        <p class="text-sm text-gray-600">Para transparencia (solo lectura).</p>
      </div>

      <div class="p-4 space-y-4">
        <div v-for="j in perJudge" :key="j.judge_id" class="border rounded-xl p-3">
          <div class="font-semibold">{{ j.judge_name }}</div>

          <div class="overflow-auto mt-3">
            <table class="min-w-[700px] w-full text-sm">
              <thead class="bg-gray-100 text-left">
                <tr>
                  <th class="p-2">Comparsa</th>
                  <th class="p-2">Total</th>
                  <th class="p-2">Detalle</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="row in j.rows" :key="row.troupe_id" class="border-t">
                  <td class="p-2 font-medium">{{ row.troupe_name }}</td>
                  <td class="p-2 font-semibold">{{ row.total }}</td>
                  <td class="p-2">
                    <span
                      v-for="c in row.by_criterion"
                      :key="c.criterion_id"
                      class="inline-flex items-center gap-1 mr-2 mb-1 px-2 py-1 rounded bg-gray-100"
                    >
                      <span class="text-gray-700">{{ c.criterion_name }}:</span>
                      <b>{{ c.score }}</b>
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

        </div>
      </div>
    </div>

    <div v-if="categoryId && !st.loading && !ranking.length && !st.error" class="text-gray-600">
      No hay resultados aún (¿categoría cerrada?).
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

onMounted(async () => {
  await categories.fetchAll()
})

const ranking = computed(() => st.ranking || [])
const perJudge = computed(() => st.perJudge || [])

async function reload() {
  if (!categoryId.value) return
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
  a.download = `resultados_categoria_${categoryId.value}.csv`
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}
</script>