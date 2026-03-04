<template>
  <div class="space-y-4">
    <div class="flex items-center justify-between gap-2">
      <h2 class="text-lg font-semibold">Criterios</h2>
      <div class="flex flex-wrap gap-2">
        <button class="px-3 py-2 rounded border" @click="creating=true">Nuevo criterio</button>
        <button class="px-3 py-2 rounded bg-gray-900 text-white" @click="reloadCriteria">Refrescar</button>
      </div>
    </div>

    <div v-if="creating" class="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-30">
      <div class="bg-white border rounded-2xl p-5 w-full max-w-2xl">
        <div class="flex items-center justify-between">
          <h3 class="font-semibold">Nuevo criterio</h3>
          <button class="px-3 py-2 rounded border" @click="creating=false">Cerrar</button>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-2 mt-3">
          <select v-model.number="createCategoryId" class="border rounded-lg px-3 py-2">
            <option :value="0">Todas las categorías</option>
            <option v-for="c in categories" :key="c.id" :value="c.id">{{ c.name }}</option>
          </select>
          <input v-model="name" class="border rounded-lg px-3 py-2 w-full" placeholder="Nombre (ej: Vestuario)" />
          <button class="px-3 py-2 rounded bg-gray-900 text-white" @click="create">Guardar</button>
        </div>
        <p v-if="err" class="text-sm text-red-600 mt-2">{{ err }}</p>
      </div>
    </div>

    <div class="bg-white border rounded-xl p-4">
      <div class="flex flex-col md:flex-row md:items-center gap-2">
        <div class="text-sm font-medium">Filtrar por categoría:</div>
        <select v-model.number="filterCategoryId" class="border rounded-lg px-3 py-2" @change="reloadCriteria">
          <option :value="0">Todas las categorías</option>
          <option v-for="c in categories" :key="c.id" :value="c.id">{{ c.name }}</option>
        </select>
      </div>
      <p class="text-xs text-gray-500 mt-2">Los criterios ahora son específicos por categoría.</p>
    </div>

    <div v-if="st.loading" class="text-gray-600">Cargando...</div>
    <div v-if="st.error" class="text-red-600 text-sm">{{ st.error }}</div>

    <div class="bg-white border rounded-xl overflow-x-auto">
      <table class="w-full min-w-[720px] text-sm">
        <thead class="bg-gray-100 text-left">
          <tr>
            <th class="p-3">Nombre</th>
            <th class="p-3">Categoría</th>
            <th class="p-3">Votos</th>
            <th class="p-3">Acciones</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="c in st.items" :key="c.id" class="border-t">
            <td class="p-3 font-medium">{{ c.name }}</td>
            <td class="p-3">{{ c.category_name || "Todas las categorías" }}</td>
            <td class="p-3">{{ c.votes_count ?? 0 }}</td>
            <td class="p-3">
              <div class="flex gap-2">
              <button class="px-3 py-2 rounded border" @click="openEdit(c)">Editar</button>
              <button
                class="px-3 py-2 rounded bg-red-600 text-white"
                @click="remove(c.id)"
                title="Eliminar criterio"
              >
                Eliminar
              </button>
              </div>
            </td>
          </tr>
          <tr v-if="!st.loading && st.items.length === 0">
            <td class="p-3 text-gray-600" colspan="4">Sin criterios.</td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-if="editing" class="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-30">
      <div class="bg-white border rounded-2xl p-5 w-full max-w-xl">
        <div class="flex items-center justify-between">
          <h3 class="font-semibold">Editar criterio</h3>
          <button class="px-3 py-2 rounded border" @click="editing=false">Cerrar</button>
        </div>
        <div class="mt-3 space-y-3">
          <label class="block">
            <span class="mb-1 block text-sm font-medium text-slate-700">Categoría</span>
            <select v-model.number="editCategoryId" class="w-full border rounded-lg px-3 py-2">
              <option :value="0">Todas las categorías</option>
              <option v-for="c in categories" :key="c.id" :value="c.id">{{ c.name }}</option>
            </select>
          </label>
          <p class="text-xs text-gray-500">Categoría actual: {{ editCategoryName }}</p>
          <label class="block">
            <span class="mb-1 block text-sm font-medium text-slate-700">Nombre del criterio</span>
            <input v-model="editName" class="w-full border rounded-lg px-3 py-2" placeholder="Ej: Vestuario" />
          </label>
        </div>
        <div class="mt-4 flex justify-end gap-2">
          <button
            class="px-3 py-2 rounded bg-red-600 text-white mr-auto"
            title="Eliminar criterio"
            @click="removeFromEdit"
          >
            Eliminar
          </button>
          <button class="px-3 py-2 rounded border" @click="editing=false">Cancelar</button>
          <button class="px-3 py-2 rounded bg-gray-900 text-white" @click="saveEdit">Guardar cambios</button>
        </div>
        <p v-if="editErr" class="text-sm text-red-600 mt-2">{{ editErr }}</p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from "vue"
import { useCriteriaStore } from "@/stores/criteria"
import http from "@/api/http"

const st = useCriteriaStore()
const name = ref("")
const err = ref("")
const edit = reactive<Record<number, string>>({})
const categories = ref<{ id: number; name: string }[]>([])
const creating = ref(false)
const createCategoryId = ref(0)
const filterCategoryId = ref(0)
const editing = ref(false)
const editErr = ref("")
const editId = ref<number | null>(null)
const editName = ref("")
const editCategoryId = ref(0)
const editCategoryName = ref("")

onMounted(async () => {
  await loadCategories()
  await reloadCriteria()
  st.items.forEach((x) => (edit[x.id] = x.name))
})

async function loadCategories() {
  const { data } = await http.get("/admin/categories")
  categories.value = data.map((c: any) => ({ id: c.id, name: c.name }))
}

async function reloadCriteria() {
  await st.fetchAll(filterCategoryId.value || null)
  st.items.forEach((x) => (edit[x.id] = x.name))
}

async function create() {
  err.value = ""
  try {
    await st.create({
      name: name.value.trim(),
      category_id: createCategoryId.value || null,
    })
    name.value = ""
    creating.value = false
    if (!filterCategoryId.value) filterCategoryId.value = createCategoryId.value
    await reloadCriteria()
  } catch (e: any) {
    err.value = e?.response?.data?.message || "Error"
  }
}

async function save(id: number) {
  try {
    const current = st.items.find((x) => x.id === id)
    await st.update(id, {
      name: (edit[id] || "").trim(),
      category_id: current?.category_id ?? null,
    })
    await reloadCriteria()
  } catch (e: any) {
    alert(e?.response?.data?.message || "Error")
  }
}

function openEdit(c: any) {
  editErr.value = ""
  editId.value = c.id
  editName.value = c.name || ""
  editCategoryId.value = Number(c.category_id || 0)
  editCategoryName.value = c.category_name || "Todas las categorías"
  editing.value = true
}

async function saveEdit() {
  editErr.value = ""
  try {
    if (!editId.value) return
    await st.update(editId.value, {
      name: editName.value.trim(),
      category_id: editCategoryId.value || null,
    })
    editing.value = false
    await reloadCriteria()
  } catch (e: any) {
    editErr.value = e?.response?.data?.message || "Error actualizando"
  }
}

async function remove(id: number) {
  if (!confirm("¿Eliminar criterio?")) return
  try {
    await st.remove(id)
    delete edit[id]
    if (editId.value === id) {
      editing.value = false
      editId.value = null
    }
  } catch (e: any) {
    alert(e?.response?.data?.message || "Error")
  }
}

async function removeFromEdit() {
  if (!editId.value) return
  await remove(editId.value)
}
</script>
