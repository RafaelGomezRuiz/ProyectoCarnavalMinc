<template>
  <div class="space-y-6 w-full">
    
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <h2 class="text-xl font-bold text-slate-800 tracking-tight">Criterios</h2>
      
      <div class="flex items-center gap-3">
        <button 
          class="rounded-lg bg-[#6F42C1] px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#5a369e] focus:ring-2 focus:ring-[#6F42C1]/50" 
          @click="creating=true"
        >
          Nuevo criterio
        </button>
        <button 
          class="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 focus:ring-2 focus:ring-slate-200" 
          @click="reloadCriteria"
        >
          Refrescar
        </button>
      </div>
    </div>

    <div class="flex flex-col sm:flex-row sm:items-center gap-4 rounded-xl border border-slate-200 bg-slate-50/50 p-5">
      <div class="text-sm font-bold text-slate-700">Filtrar por categoría:</div>
      <select v-model.number="filterCategoryId" class="w-full sm:w-64 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-[#007BFF] focus:ring-2 focus:ring-[#007BFF]/20" @change="reloadCriteria">
        <option :value="0">Todas las categorías</option>
        <option v-for="c in categories" :key="c.id" :value="c.id">{{ c.name }}</option>
      </select>
      <p class="text-xs font-medium text-slate-500 sm:ml-auto">Los criterios ahora son específicos por categoría.</p>
    </div>

    <div v-if="st.loading" class="flex items-center gap-2 text-sm font-medium text-slate-500">
      <span class="animate-pulse h-2 w-2 rounded-full bg-[#007BFF]"></span> Cargando criterios...
    </div>
    <div v-if="st.error" class="rounded-lg border border-red-200 bg-red-50 p-3 text-sm font-medium text-red-600">
      {{ st.error }}
    </div>

    <div class="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full min-w-[720px] text-left text-sm text-slate-600">
          <thead class="bg-slate-50 text-slate-900 border-b border-slate-200">
            <tr>
              <th class="px-6 py-4 font-bold tracking-wide">Nombre</th>
              <th class="px-6 py-4 font-bold tracking-wide">Categoría</th>
              <th class="px-6 py-4 font-bold tracking-wide">Votos</th>
              <th class="px-6 py-4 font-bold tracking-wide">Acciones</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <tr v-for="c in st.items" :key="c.id" class="transition-colors hover:bg-slate-50/50">
              <td class="px-6 py-4 font-semibold text-slate-900">{{ c.name }}</td>
              <td class="px-6 py-4">{{ c.category_name || "Todas las categorías" }}</td>
              <td class="px-6 py-4">
                <span class="inline-flex rounded-full bg-slate-100 px-3 py-1 font-semibold text-slate-700">
                  {{ c.votes_count ?? 0 }}
                </span>
              </td>
              <td class="px-6 py-4">
                <div class="flex flex-wrap gap-2">
                  <div class="flex items-center gap-2">
                    <button class="rounded-md border border-[#E0B50F]/30 bg-white p-1.5 text-[#E0B50F] hover:bg-[#E0B50F]/10 transition" title="Editar criterio" @click="openEdit(c)">
                      <svg class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L6.832 19.82a4.5 4.5 0 01-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 011.13-1.897L16.863 4.487zm0 0L19.5 7.125" /></svg>
                    </button>

                    <button class="rounded-md bg-red-600 p-1.5 text-white hover:bg-red-700 transition" title="Eliminar criterio" @click="remove(c.id)">
                      <svg class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-4v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                    </button>
                  </div>
                </div>
              </td>
            </tr>
            <tr v-if="!st.loading && st.items.length === 0">
              <td class="px-6 py-8 text-center text-slate-500 font-medium" colspan="4">No se encontraron criterios.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div v-if="creating" class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <div class="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-xl">
        <div class="mb-5 flex items-center justify-between border-b border-slate-100 pb-4">
          <h3 class="text-lg font-bold text-slate-800">Nuevo criterio</h3>
          <button class="text-slate-400 hover:text-slate-600" @click="creating=false">✕</button>
        </div>
        
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label class="block">
            <span class="mb-1.5 block text-sm font-semibold text-slate-700">Categoría</span>
            <select v-model.number="createCategoryId" class="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm outline-none transition focus:border-[#007BFF] focus:bg-white">
              <option :value="0">Todas las categorías</option>
              <option v-for="c in categories" :key="c.id" :value="c.id">{{ c.name }}</option>
            </select>
          </label>
          <label class="block">
            <span class="mb-1.5 block text-sm font-semibold text-slate-700">Nombre del criterio</span>
            <input v-model="name" class="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm outline-none transition focus:border-[#007BFF] focus:bg-white" placeholder="Ej: Vestuario" />
          </label>
        </div>

        <p v-if="err" class="mt-4 text-sm font-medium text-red-600">{{ err }}</p>
        
        <div class="mt-6 flex justify-end gap-3 pt-4 border-t border-slate-100">
          <button class="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50" @click="creating=false">Cancelar</button>
          <button class="rounded-lg bg-[#6F42C1] px-4 py-2 text-sm font-medium text-white hover:bg-[#5a369e]" @click="create">Guardar criterio</button>
        </div>
      </div>
    </div>

    <div v-if="editing" class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <div class="w-full max-w-xl rounded-2xl bg-white p-6 shadow-xl">
        <div class="mb-5 flex items-center justify-between border-b border-slate-100 pb-4">
          <h3 class="text-lg font-bold text-slate-800">Editar criterio</h3>
          <button class="text-slate-400 hover:text-slate-600" @click="editing=false">✕</button>
        </div>
        
        <div class="space-y-4">
          <label class="block">
            <span class="mb-1.5 block text-sm font-semibold text-slate-700">Categoría</span>
            <select v-model.number="editCategoryId" class="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm outline-none transition focus:border-[#007BFF] focus:bg-white">
              <option :value="0">Todas las categorías</option>
              <option v-for="c in categories" :key="c.id" :value="c.id">{{ c.name }}</option>
            </select>
            <p class="mt-1.5 text-xs font-medium text-[#007BFF]">Categoría actual: {{ editCategoryName }}</p>
          </label>
          
          <label class="block">
            <span class="mb-1.5 block text-sm font-semibold text-slate-700">Nombre del criterio</span>
            <input v-model="editName" class="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm outline-none transition focus:border-[#007BFF] focus:bg-white" placeholder="Ej: Vestuario" />
          </label>
        </div>

        <p v-if="editErr" class="mt-4 text-sm font-medium text-red-600">{{ editErr }}</p>
        
        <div class="mt-6 flex items-center pt-4 border-t border-slate-100">
          <button 
            class="rounded-lg bg-red-50 px-4 py-2 text-sm font-medium text-red-600 transition hover:bg-red-100 mr-auto" 
            title="Eliminar criterio" 
            @click="removeFromEdit"
          >
            Eliminar
          </button>
          
          <div class="flex gap-3">
            <button class="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50" @click="editing=false">Cancelar</button>
            <button class="rounded-lg bg-[#007BFF] px-4 py-2 text-sm font-medium text-white hover:bg-[#0069d9]" @click="saveEdit">Actualizar criterio</button>
          </div>
        </div>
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