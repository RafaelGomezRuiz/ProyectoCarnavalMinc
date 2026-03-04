<template>
  <div class="space-y-4">
    <div class="flex items-center justify-between">
      <div>
        <h2 class="text-lg font-semibold">Calificar comparsa</h2>
        <p class="text-sm text-gray-600">Categoría: {{ categoryId }} | Comparsa: {{ troupeId }}</p>
      </div>
      <div class="flex gap-2">
        <button class="px-3 py-2 rounded border" @click="back">Volver</button>
        <button class="px-3 py-2 rounded bg-gray-900 text-white" @click="loadCriteria">Refrescar</button>
      </div>
    </div>

    <div v-if="loading" class="text-gray-600">Cargando criterios...</div>
    <div v-if="error" class="text-red-600 text-sm">{{ error }}</div>

    <div v-if="criteria.length" class="bg-white border rounded-2xl p-4 space-y-4">
      <div class="flex items-center justify-between">
        <div class="font-semibold">Puntuación (1 - 10)</div>
        <div class="text-sm text-gray-600">
          Total parcial: <span class="font-semibold">{{ total }}</span>
        </div>
      </div>

      <div v-for="c in criteria" :key="c.id" class="border rounded-xl p-3">
        <div class="flex items-center justify-between">
          <div class="font-medium">{{ c.name }}</div>
          <div class="text-sm text-gray-700">
            <span class="font-semibold">{{ scores[c.id] }}</span>/10
          </div>
        </div>

        <input
          class="w-full mt-3"
          type="range"
          min="1"
          max="10"
          step="1"
          v-model.number="scores[c.id]"
        />

        <div class="mt-2 flex gap-2 flex-wrap">
          <button
            v-for="n in 10"
            :key="n"
            class="px-2 py-1 rounded border text-sm"
            :class="scores[c.id] === n ? 'bg-gray-900 text-white border-gray-900' : ''"
            @click="scores[c.id] = n"
            type="button"
          >
            {{ n }}
          </button>
        </div>
      </div>

      <div class="flex items-center justify-end gap-2">
        <button class="px-3 py-2 rounded border" @click="reset" type="button">Reset</button>
        <button class="px-3 py-2 rounded bg-gray-900 text-white" :disabled="submitting" @click="submit" type="button">
          {{ submitting ? "Enviando..." : "Enviar evaluación" }}
        </button>
      </div>

      <p v-if="submitMsg" class="text-sm text-green-700">{{ submitMsg }}</p>
      <p v-if="submitErr" class="text-sm text-red-600">{{ submitErr }}</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from "vue"
import { useRoute, useRouter } from "vue-router"
import http from "@/api/http"

const route = useRoute()
const router = useRouter()

const categoryId = Number(route.params.categoryId)
const troupeId = Number(route.params.troupeId)

const criteria = ref<{ id: number; name: string }[]>([])
const scores = reactive<Record<number, number>>({})

const loading = ref(false)
const error = ref("")

const submitting = ref(false)
const submitErr = ref("")
const submitMsg = ref("")

async function loadCriteria() {
  loading.value = true
  error.value = ""
  try {
    const { data } = await http.get("/judge/criteria", { params: { category_id: categoryId } })
    criteria.value = data
    // inicializar si no existe
    criteria.value.forEach((c) => {
      if (!scores[c.id]) scores[c.id] = 1
    })
  } catch (e: any) {
    error.value = e?.response?.data?.message || "Error cargando criterios"
  } finally {
    loading.value = false
  }
}

const total = computed(() => {
  return criteria.value.reduce((acc, c) => acc + (Number(scores[c.id] || 0)), 0)
})

function reset() {
  criteria.value.forEach((c) => (scores[c.id] = 1))
  submitErr.value = ""
  submitMsg.value = ""
}

function validateAll() {
  // todos criterios presentes + rango
  for (const c of criteria.value) {
    const v = Number(scores[c.id])
    if (!Number.isFinite(v) || v < 1 || v > 10) return `Puntuación inválida en ${c.name}`
  }
  return ""
}

async function submit() {
  submitErr.value = ""
  submitMsg.value = ""

  const v = validateAll()
  if (v) { submitErr.value = v; return }

  submitting.value = true
  try {
    const payloadScores: Record<number, number> = {}
    criteria.value.forEach((c) => (payloadScores[c.id] = Number(scores[c.id])))

    const { data } = await http.post("/judge/votes/submit", {
      troupe_id: troupeId,
      scores: payloadScores,
    })

    submitMsg.value = data?.message || "Guardado"
    // volver a lista
    setTimeout(() => router.push(`/judge/category/${categoryId}/troupes`), 500)
  } catch (e: any) {
    submitErr.value = e?.response?.data?.message || "No se pudo enviar"
  } finally {
    submitting.value = false
  }
}

function back() {
  router.push(`/judge/category/${categoryId}/troupes`)
}

onMounted(loadCriteria)
</script>
