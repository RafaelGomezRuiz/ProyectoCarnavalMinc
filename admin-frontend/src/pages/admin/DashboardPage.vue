<template>
  <div class="space-y-4">
    <div class="flex items-center justify-between">
      <h2 class="text-lg font-semibold">Dashboard</h2>
      <button class="px-3 py-2 rounded bg-gray-900 text-white" @click="refresh">Refrescar</button>
    </div>

    <div v-if="st.loading" class="text-gray-600">Cargando...</div>
    <div v-if="st.error" class="text-red-600 text-sm">{{ st.error }}</div>

    <div class="bg-white border rounded-xl overflow-hidden">
      <table class="w-full text-sm">
        <thead class="bg-gray-100 text-left">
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
          <tr v-for="r in st.rows" :key="r.category_id" class="border-t">
            <td class="p-3 font-medium">{{ r.category_name }}</td>
            <td class="p-3">{{ r.judges_assigned }}/3</td>
            <td class="p-3">{{ r.troupes }}</td>
            <td class="p-3">{{ r.actual_votes }} / {{ r.expected_votes }}</td>
            <td class="p-3">{{ r.progress_percent }}%</td>
            <td class="p-3">
              <span
                class="px-2 py-1 rounded text-xs"
                :class="r.is_closed ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'"
              >
                {{ r.is_closed ? "Cerrada" : "Abierta" }}
              </span>
            </td>
          </tr>
          <tr v-if="!st.loading && st.rows.length === 0">
            <td class="p-3 text-gray-600" colspan="6">Sin datos.</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted } from "vue"
import { useDashboardStore } from "@/stores/dashboard"

const st = useDashboardStore()

const refresh = () => st.fetchProgress()

onMounted(refresh)
</script>