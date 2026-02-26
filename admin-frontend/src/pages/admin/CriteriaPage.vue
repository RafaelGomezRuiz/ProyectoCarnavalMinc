<template>
  <div class="space-y-4">
    <div class="flex items-center justify-between">
      <h2 class="text-lg font-semibold">Criterios</h2>
      <button class="px-3 py-2 rounded bg-gray-900 text-white" @click="st.fetchAll">Refrescar</button>
    </div>

    <div class="bg-white border rounded-xl p-4">
      <h3 class="font-semibold">Nuevo criterio</h3>
      <div class="flex gap-2 mt-3">
        <input v-model="name" class="border rounded-lg px-3 py-2 w-full" placeholder="Nombre (ej: Vestuario)" />
        <button class="px-3 py-2 rounded bg-gray-900 text-white" @click="create">Guardar</button>
      </div>
      <p v-if="err" class="text-sm text-red-600 mt-2">{{ err }}</p>
    </div>

    <div v-if="st.loading" class="text-gray-600">Cargando...</div>
    <div v-if="st.error" class="text-red-600 text-sm">{{ st.error }}</div>

    <div class="bg-white border rounded-xl overflow-hidden">
      <table class="w-full text-sm">
        <thead class="bg-gray-100 text-left">
          <tr>
            <th class="p-3">Nombre</th>
            <th class="p-3">Acciones</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="c in st.items" :key="c.id" class="border-t">
            <td class="p-3">
              <input v-model="edit[c.id]" class="border rounded-lg px-3 py-2 w-full" />
            </td>
            <td class="p-3 flex gap-2">
              <button class="px-3 py-2 rounded border" @click="save(c.id)">Guardar</button>
              <button class="px-3 py-2 rounded bg-red-600 text-white" @click="remove(c.id)">Eliminar</button>
            </td>
          </tr>
          <tr v-if="!st.loading && st.items.length === 0">
            <td class="p-3 text-gray-600" colspan="2">Sin criterios.</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from "vue"
import { useCriteriaStore } from "@/stores/criteria"

const st = useCriteriaStore()
const name = ref("")
const err = ref("")
const edit = reactive<Record<number, string>>({})

onMounted(async () => {
  await st.fetchAll()
  st.items.forEach((x) => (edit[x.id] = x.name))
})

async function create() {
  err.value = ""
  try {
    await st.create({ name: name.value.trim() })
    name.value = ""
    st.items.forEach((x) => (edit[x.id] = x.name))
  } catch (e: any) {
    err.value = e?.response?.data?.message || "Error"
  }
}

async function save(id: number) {
  try {
    await st.update(id, { name: (edit[id] || "").trim() })
  } catch (e: any) {
    alert(e?.response?.data?.message || "Error")
  }
}

async function remove(id: number) {
  if (!confirm("¿Eliminar criterio?")) return
  try {
    await st.remove(id)
    delete edit[id]
  } catch (e: any) {
    alert(e?.response?.data?.message || "Error")
  }
}
</script>