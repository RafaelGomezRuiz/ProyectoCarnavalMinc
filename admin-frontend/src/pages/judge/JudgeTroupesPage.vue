<template>
  <div class="space-y-4">
    <div class="flex items-center justify-between">
      <div>
        <h2 class="text-lg font-semibold">Comparsas</h2>
        <p class="text-sm text-gray-600">Categoría ID: {{ categoryId }}</p>
      </div>
      <div class="flex gap-2">
        <button class="px-3 py-2 rounded border" @click="goBack">Volver</button>
        <button class="px-3 py-2 rounded bg-gray-900 text-white" @click="loadAll">Refrescar</button>
      </div>
    </div>

    <div class="bg-white border rounded-xl p-4 flex flex-wrap gap-3 items-center">
      <input v-model="q" class="border rounded-lg px-3 py-2" placeholder="Buscar por nombre o número..." />
      <span class="text-sm text-gray-600">
        Evaluadas: {{ votedIds.size }} / {{ troupes.length }}
      </span>
    </div>

    <div v-if="loading" class="text-gray-600">Cargando...</div>
    <div v-if="error" class="text-red-600 text-sm">{{ error }}</div>

    <div class="bg-white border rounded-xl overflow-hidden">
      <table class="w-full text-sm">
        <thead class="bg-gray-100 text-left">
          <tr>
            <th class="p-3">#</th>
            <th class="p-3">Comparsa</th>
            <th class="p-3">Estado</th>
            <th class="p-3">Acción</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="t in filtered" :key="t.id" class="border-t">
            <td class="p-3 font-medium">{{ t.parade_number }}</td>
            <td class="p-3">{{ t.name }}</td>
            <td class="p-3">
              <span
                class="px-2 py-1 rounded text-xs"
                :class="votedIds.has(t.id) ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'"
              >
                {{ votedIds.has(t.id) ? "Evaluada" : "Pendiente" }}
              </span>
            </td>
            <td class="p-3">
              <button
                class="px-3 py-2 rounded bg-gray-900 text-white"
                @click="goVote(t.id)"
              >
                Calificar
              </button>
            </td>
          </tr>
          <tr v-if="!loading && filtered.length === 0">
            <td class="p-3 text-gray-600" colspan="4">Sin comparsas.</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from "vue"
import { useRoute, useRouter } from "vue-router"
import http from "@/api/http"

const route = useRoute()
const router = useRouter()

const categoryId = Number(route.params.categoryId)

const troupes = ref<any[]>([])
const votedIds = ref<Set<number>>(new Set())

const loading = ref(false)
const error = ref("")
const q = ref("")

async function loadAll() {
  loading.value = true
  error.value = ""
  try {
    const [tr, hist] = await Promise.all([
      http.get(`/judge/categories/${categoryId}/troupes`),
      http.get(`/judge/categories/${categoryId}/history`),
    ])
    troupes.value = tr.data
    votedIds.value = new Set((hist.data?.voted_troupe_ids || []).map((x: any) => Number(x)))
  } catch (e: any) {
    error.value = e?.response?.data?.message || "Error cargando"
  } finally {
    loading.value = false
  }
}

const filtered = computed(() => {
  const s = q.value.trim().toLowerCase()
  if (!s) return troupes.value
  return troupes.value.filter((t) =>
    t.name.toLowerCase().includes(s) || String(t.parade_number).includes(s)
  )
})

function goVote(troupeId: number) {
  router.push(`/judge/vote/${categoryId}/${troupeId}`)
}

function goBack() {
  router.push("/judge")
}

onMounted(loadAll)
</script>