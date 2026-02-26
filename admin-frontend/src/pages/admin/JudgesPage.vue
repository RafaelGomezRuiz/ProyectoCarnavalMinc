<template>
  <div class="space-y-4">
    <div class="flex items-center justify-between">
      <h2 class="text-lg font-semibold">Jurados</h2>
      <button class="px-3 py-2 rounded bg-gray-900 text-white" @click="loadAll">Refrescar</button>
    </div>

    <div class="bg-white border rounded-xl p-4 space-y-3">
      <h3 class="font-semibold">Crear jurado</h3>
      <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
        <input v-model="form.name" class="border rounded-lg px-3 py-2" placeholder="Nombre" />
        <input v-model="form.email" class="border rounded-lg px-3 py-2" placeholder="Email" />
        <input v-model="form.password" class="border rounded-lg px-3 py-2" placeholder="Password" type="password" />
      </div>
      <button class="px-3 py-2 rounded bg-gray-900 text-white" @click="createJudge">Guardar</button>
      <p v-if="err" class="text-sm text-red-600">{{ err }}</p>
    </div>

    <div v-if="st.loading" class="text-gray-600">Cargando...</div>
    <div v-if="st.error" class="text-red-600 text-sm">{{ st.error }}</div>

    <div class="bg-white border rounded-xl overflow-hidden">
      <table class="w-full text-sm">
        <thead class="bg-gray-100 text-left">
          <tr>
            <th class="p-3">Jurado</th>
            <th class="p-3">Email</th>
            <th class="p-3">Asignación</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="j in st.judges" :key="j.id" class="border-t">
            <td class="p-3 font-medium">{{ j.name }}</td>
            <td class="p-3">{{ j.email }}</td>
            <td class="p-3">
              <button class="px-3 py-2 rounded border" @click="openAssign(j.id, j.name)">
                Asignar categorías
              </button>
            </td>
          </tr>

          <tr v-if="!st.loading && st.judges.length === 0">
            <td class="p-3 text-gray-600" colspan="3">Sin jurados.</td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Modal asignación -->
    <div v-if="assigning" class="fixed inset-0 bg-black/40 flex items-center justify-center p-4">
      <div class="bg-white rounded-2xl border w-full max-w-2xl p-5">
        <div class="flex items-center justify-between">
          <h3 class="font-semibold">Asignar categorías: {{ assignJudgeName }}</h3>
          <button class="px-3 py-2 rounded border" @click="assigning=false">Cerrar</button>
        </div>

        <p class="text-sm text-gray-600 mt-2">
          Regla: <b>máximo 3 jurados por categoría</b> (validado en UI).
        </p>

        <div class="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
          <label
            v-for="c in st.categories"
            :key="c.id"
            class="flex items-center justify-between border rounded-xl px-3 py-2"
          >
            <div>
              <div class="font-medium">{{ c.name }}</div>
              <div class="text-xs text-gray-600">
                Asignados (UI): {{ assignedCount(c.id) }}/3
                <span v-if="c.is_closed" class="ml-2 text-green-700">(cerrada)</span>
              </div>
            </div>

            <input
              type="checkbox"
              :value="c.id"
              v-model="selectedCategoryIds"
              :disabled="isDisabledCategory(c.id)"
            />
          </label>
        </div>

        <div class="mt-4 flex justify-end gap-2">
          <button class="px-3 py-2 rounded border" @click="assigning=false">Cancelar</button>
          <button class="px-3 py-2 rounded bg-gray-900 text-white" @click="saveAssign">
            Guardar asignación
          </button>
        </div>

        <p v-if="assignErr" class="text-sm text-red-600 mt-2">{{ assignErr }}</p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from "vue"
import { useJudgesStore } from "@/stores/judges"

const st = useJudgesStore()

const form = reactive({ name: "", email: "", password: "" })
const err = ref("")

const assigning = ref(false)
const assignErr = ref("")
const assignJudgeId = ref<number | null>(null)
const assignJudgeName = ref("")
const selectedCategoryIds = ref<number[]>([])

// Estado UI local para conteos: categoryId -> judgeIds
const uiAssignments = ref<Record<number, number[]>>({})

onMounted(loadAll)

async function loadAll() {
  await st.fetchJudges()
  await st.fetchCategories()
}

async function createJudge() {
  err.value = ""
  try {
    await st.createJudge({ ...form })
    form.name = ""; form.email = ""; form.password = ""
  } catch (e: any) {
    err.value = e?.response?.data?.message || "Error creando jurado"
  }
}

function assignedCount(categoryId: number) {
  return (uiAssignments.value[categoryId] || []).length
}

function openAssign(judgeId: number, judgeName: string) {
  assignErr.value = ""
  assignJudgeId.value = judgeId
  assignJudgeName.value = judgeName

  // No tenemos asignaciones desde API, así que iniciamos vacío (o lo que exista en UI)
  selectedCategoryIds.value = []

  assigning.value = true
}

function isDisabledCategory(categoryId: number) {
  const selected = selectedCategoryIds.value.includes(categoryId)
  const count = assignedCount(categoryId)
  return !selected && count >= 3 // si no está marcado, y ya hay 3, lo bloquea
}

async function saveAssign() {
  assignErr.value = ""
  try {
    const judgeId = assignJudgeId.value!
    // Validación UI: no permitir que una categoría supere 3
    for (const catId of selectedCategoryIds.value) {
      const list = uiAssignments.value[catId] || []
      if (!list.includes(judgeId) && list.length >= 3) {
        throw new Error("Una categoría no puede tener más de 3 jurados.")
      }
    }

    await st.assignJudgeCategories(judgeId, selectedCategoryIds.value)

    // Actualiza UI local (agregar judgeId en cada categoría seleccionada)
    // y quitarlo de categorías donde estaba (en UI)
    Object.keys(uiAssignments.value).forEach((k) => {
      const cid = Number(k)
      uiAssignments.value[cid] = (uiAssignments.value[cid] || []).filter((x) => x !== judgeId)
    })
    selectedCategoryIds.value.forEach((cid) => {
      uiAssignments.value[cid] = uiAssignments.value[cid] || []
      if (!uiAssignments.value[cid].includes(judgeId)) uiAssignments.value[cid].push(judgeId)
    })

    assigning.value = false
  } catch (e: any) {
    assignErr.value = e?.response?.data?.message || e?.message || "Error asignando"
  }
}
</script>