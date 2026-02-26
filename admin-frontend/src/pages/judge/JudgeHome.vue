<template>
  <div class="space-y-4">
    <div class="flex items-center justify-between">
      <h2 class="text-lg font-semibold">Mis categorías</h2>
      <button class="px-3 py-2 rounded bg-gray-900 text-white" @click="loadAll">Refrescar</button>
    </div>

    <div v-if="loading" class="text-gray-600">Cargando...</div>
    <div v-if="error" class="text-red-600 text-sm">{{ error }}</div>

    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div v-for="c in categories" :key="c.id" class="bg-white border rounded-2xl p-4">
        <div class="flex items-center justify-between">
          <div>
            <div class="font-semibold">{{ c.name }}</div>
            <div class="text-sm text-gray-600">
              Estado: <span class="font-medium">{{ c.is_closed ? "Cerrada" : "Abierta" }}</span>
            </div>
          </div>
          <span
            class="px-2 py-1 rounded text-xs"
            :class="c.is_closed ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'"
          >
            {{ c.is_closed ? "Cerrada" : "Abierta" }}
          </span>
        </div>

        <div class="mt-3 flex gap-2">
          <button
            class="px-3 py-2 rounded border"
            @click="goCategory(c.id)"
          >
            Ver comparsas
          </button>
        </div>
      </div>
    </div>

    <div v-if="!loading && categories.length === 0" class="text-gray-600">
      No tienes categorías asignadas.
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from "vue"
import { useRouter } from "vue-router"
import http from "@/api/http"

const router = useRouter()

const categories = ref<any[]>([])
const loading = ref(false)
const error = ref("")

async function loadAll() {
  loading.value = true
  error.value = ""
  try {
    const { data } = await http.get("/judge/my-categories")
    categories.value = data
  } catch (e: any) {
    error.value = e?.response?.data?.message || "Error cargando categorías"
  } finally {
    loading.value = false
  }
}

function goCategory(categoryId: number) {
  router.push({ path: `/judge`, query: { category: String(categoryId) } })
  // Redirige a lista de comparsas (usamos la misma página de votación para escoger)
  router.push(`/judge/category/${categoryId}/troupes`)
}

onMounted(loadAll)
</script>