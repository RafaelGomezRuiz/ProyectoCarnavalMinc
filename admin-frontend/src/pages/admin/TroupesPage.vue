<template>
  <div class="space-y-6 w-full">
    
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <h2 class="text-xl font-bold text-slate-800 tracking-tight">Comparsas</h2>
      
      <div class="flex items-center gap-3">
        <button 
          class="rounded-lg bg-[#6F42C1] px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#5a369e] focus:ring-2 focus:ring-[#6F42C1]/50" 
          @click="creating = true"
        >
          Nueva comparsa
        </button>
        <button 
          class="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 focus:ring-2 focus:ring-slate-200" 
          @click="loadAll"
        >
          Refrescar
        </button>
      </div>
    </div>

    <div class="flex flex-col sm:flex-row sm:items-center gap-4 rounded-xl border border-slate-200 bg-slate-50/50 p-5">
      <span class="text-sm font-bold text-slate-700">Filtros:</span>
      
      <select v-model.number="filterCategoryId" class="w-full sm:w-64 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-[#007BFF] focus:ring-2 focus:ring-[#007BFF]/20">
        <option :value="0">Todas las categorías</option>
        <option v-for="c in categories.items" :key="c.id" :value="c.id">{{ c.name }}</option>
      </select>
      
      <input v-model="q" class="w-full sm:w-64 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-[#007BFF] focus:ring-2 focus:ring-[#007BFF]/20" placeholder="Buscar por nombre, # o provincia..." />
    </div>

    <div v-if="troupes.loading" class="flex items-center gap-2 text-sm font-medium text-slate-500">
      <span class="animate-pulse h-2 w-2 rounded-full bg-[#007BFF]"></span> Cargando comparsas...
    </div>
    <div v-if="troupes.error" class="rounded-lg border border-red-200 bg-red-50 p-3 text-sm font-medium text-red-600">
      {{ troupes.error }}
    </div>

    <div class="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full text-left text-sm text-slate-600">
          <thead class="bg-slate-50 text-slate-900 border-b border-slate-200">
            <tr>
              <th class="px-6 py-4 font-bold tracking-wide">Categoría</th>
              <th class="px-6 py-4 font-bold tracking-wide">#</th>
              <th class="px-6 py-4 font-bold tracking-wide">Comparsa</th>
              <th class="px-6 py-4 font-bold tracking-wide">Provincia</th>
              <th class="px-6 py-4 font-bold tracking-wide">Representante</th>
              <th class="px-6 py-4 font-bold tracking-wide">Acciones</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <tr v-for="t in filtered" :key="t.id" class="transition-colors hover:bg-slate-50/50">
              <td class="px-6 py-4">{{ t.category?.name || t.category_id }}</td>
              <td class="px-6 py-4 font-semibold text-slate-900">{{ t.parade_number }}</td>
              <td class="px-6 py-4 font-semibold text-slate-900">{{ t.name }}</td>
              <td class="px-6 py-4">{{ t.province?.name || "-" }}</td>
              <td class="px-6 py-4">{{ t.representative || "-" }}</td>
              <td class="px-6 py-4">
                <div class="flex items-center gap-2">
  <button class="rounded-md border border-[#E0B50F]/30 bg-white p-1.5 text-[#E0B50F] hover:bg-[#E0B50F]/10 transition" title="Editar comparsa" @click="openEdit(t)">
    <svg class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L6.832 19.82a4.5 4.5 0 01-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 011.13-1.897L16.863 4.487zm0 0L19.5 7.125" /></svg>
  </button>

  <button class="rounded-md bg-red-600 p-1.5 text-white hover:bg-red-700 transition" title="Eliminar comparsa" @click="remove(t.id)">
    <svg class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-4v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
  </button>
</div>
              </td>
            </tr>
            <tr v-if="!troupes.loading && filtered.length === 0">
              <td class="px-6 py-8 text-center text-slate-500 font-medium" colspan="6">No se encontraron comparsas.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div v-if="creating" class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <div class="w-full max-w-xl rounded-2xl bg-white p-6 shadow-xl">
        <div class="mb-5 flex items-center justify-between border-b border-slate-100 pb-4">
          <h3 class="text-lg font-bold text-slate-800">Nueva comparsa</h3>
          <button class="text-slate-400 hover:text-slate-600" @click="creating=false">✕</button>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label class="block md:col-span-1">
            <span class="mb-1.5 block text-sm font-semibold text-slate-700">Categoría</span>
            <select v-model.number="form.category_id" class="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm outline-none transition focus:border-[#007BFF] focus:bg-white">
              <option :value="0">-- Categoría --</option>
              <option v-for="c in categories.items" :key="c.id" :value="c.id">
                {{ c.name }} {{ c.is_closed ? "(cerrada)" : "" }}
              </option>
            </select>
          </label>
          
          <label class="block md:col-span-1">
            <span class="mb-1.5 block text-sm font-semibold text-slate-700">Provincia</span>
            <select v-model.number="form.province_id" class="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm outline-none transition focus:border-[#007BFF] focus:bg-white">
              <option :value="0">-- Provincia --</option>
              <option v-for="p in provinces.items" :key="`create-troupe-province-${p.id}`" :value="p.id">{{ p.name }}</option>
            </select>
          </label>

          <label class="block md:col-span-1">
            <span class="mb-1.5 block text-sm font-semibold text-slate-700">Número de desfile</span>
            <input v-model.number="form.parade_number" class="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm outline-none transition focus:border-[#007BFF] focus:bg-white" type="number" min="1" />
          </label>

          <label class="block md:col-span-2">
            <span class="mb-1.5 block text-sm font-semibold text-slate-700">Nombre de la comparsa</span>
            <input v-model="form.name" class="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm outline-none transition focus:border-[#007BFF] focus:bg-white" placeholder="Ej: Los Broncos" />
          </label>

          <label class="block md:col-span-2">
            <span class="mb-1.5 block text-sm font-semibold text-slate-700">Representante</span>
            <input v-model="form.representative" class="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm outline-none transition focus:border-[#007BFF] focus:bg-white" placeholder="Opcional" />
          </label>
        </div>

        <p v-if="err" class="mt-4 text-sm font-medium text-red-600">{{ err }}</p>

        <div class="mt-6 flex justify-end gap-3 pt-4 border-t border-slate-100">
          <button class="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50" @click="creating=false">Cancelar</button>
          <button class="rounded-lg bg-[#6F42C1] px-4 py-2 text-sm font-medium text-white hover:bg-[#5a369e]" @click="create">Guardar comparsa</button>
        </div>
      </div>
    </div>

    <div v-if="editing" class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <div class="w-full max-w-xl rounded-2xl bg-white p-6 shadow-xl">
        <div class="mb-5 flex items-center justify-between border-b border-slate-100 pb-4">
          <h3 class="text-lg font-bold text-slate-800">Editar comparsa</h3>
          <button class="text-slate-400 hover:text-slate-600" @click="editing=false">✕</button>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label class="block md:col-span-1">
            <span class="mb-1.5 block text-sm font-semibold text-slate-700">Categoría</span>
            <select v-model.number="editForm.category_id" class="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm outline-none transition focus:border-[#007BFF] focus:bg-white">
              <option v-for="c in categories.items" :key="c.id" :value="c.id">
                {{ c.name }} {{ c.is_closed ? "(cerrada)" : "" }}
              </option>
            </select>
          </label>
          
          <label class="block md:col-span-1">
            <span class="mb-1.5 block text-sm font-semibold text-slate-700">Provincia</span>
            <select v-model.number="editForm.province_id" class="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm outline-none transition focus:border-[#007BFF] focus:bg-white">
              <option :value="0">-- Provincia --</option>
              <option v-for="p in provinces.items" :key="`edit-troupe-province-${p.id}`" :value="p.id">{{ p.name }}</option>
            </select>
          </label>

          <label class="block md:col-span-1">
            <span class="mb-1.5 block text-sm font-semibold text-slate-700">Número de desfile</span>
            <input v-model.number="editForm.parade_number" class="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm outline-none transition focus:border-[#007BFF] focus:bg-white" type="number" min="1" />
          </label>

          <label class="block md:col-span-2">
            <span class="mb-1.5 block text-sm font-semibold text-slate-700">Nombre de la comparsa</span>
            <input v-model="editForm.name" class="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm outline-none transition focus:border-[#007BFF] focus:bg-white" />
          </label>

          <label class="block md:col-span-2">
            <span class="mb-1.5 block text-sm font-semibold text-slate-700">Representante</span>
            <input v-model="editForm.representative" class="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm outline-none transition focus:border-[#007BFF] focus:bg-white" />
          </label>
        </div>

        <p v-if="editErr" class="mt-4 text-sm font-medium text-red-600">{{ editErr }}</p>

        <div class="mt-6 flex justify-end gap-3 pt-4 border-t border-slate-100">
          <button class="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50" @click="editing=false">Cancelar</button>
          <button class="rounded-lg bg-[#007BFF] px-4 py-2 text-sm font-medium text-white hover:bg-[#0069d9]" @click="saveEdit">Actualizar comparsa</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from "vue"
import { useCategoriesStore } from "@/stores/categories"
import { useTroupesStore, type Troupe } from "@/stores/troupes"
import { useProvincesStore } from "@/stores/provinces"

const categories = useCategoriesStore()
const troupes = useTroupesStore()
const provinces = useProvincesStore()

// Nueva variable reactiva para controlar el modal de creación
const creating = ref(false)

const form = reactive({ category_id: 0, province_id: 0, name: "", parade_number: 1, representative: "" })
const err = ref("")

const filterCategoryId = ref(0)
const q = ref("")

const editing = ref(false)
const editErr = ref("")
const editId = ref<number | null>(null)
const editForm = reactive({ category_id: 0, province_id: 0, name: "", parade_number: 1, representative: "" })

onMounted(loadAll)

async function loadAll() {
  await Promise.all([categories.fetchAll(), provinces.fetchAll(), troupes.fetchAll()])
}

const filtered = computed(() => {
  const s = q.value.trim().toLowerCase()
  return troupes.items.filter((t) => {
    if (filterCategoryId.value && t.category_id !== filterCategoryId.value) return false
    if (!s) return true
    return (
      t.name.toLowerCase().includes(s) ||
      String(t.parade_number).includes(s) ||
      (t.category?.name || "").toLowerCase().includes(s) ||
      (t.province?.name || "").toLowerCase().includes(s)
    )
  })
})

async function create() {
  err.value = ""
  try {
    if (!form.category_id) throw new Error("Selecciona categoría")
    await troupes.create({
      category_id: form.category_id,
      province_id: form.province_id || null,
      name: form.name.trim(),
      parade_number: Number(form.parade_number),
      representative: form.representative?.trim() || "",
    })
    form.name = ""; form.representative = ""; form.parade_number = 1; form.category_id = 0; form.province_id = 0
    // Cerramos el modal de creación al terminar con éxito
    creating.value = false 
  } catch (e: any) {
    err.value = e?.response?.data?.message || e?.message || "Error"
  }
}

function openEdit(t: Troupe) {
  editErr.value = ""
  editId.value = t.id
  editForm.category_id = t.category_id
  editForm.province_id = Number(t.province_id || 0)
  editForm.name = t.name
  editForm.parade_number = t.parade_number
  editForm.representative = t.representative || ""
  editing.value = true
}

async function saveEdit() {
  editErr.value = ""
  try {
    await troupes.update(editId.value!, {
      category_id: editForm.category_id,
      province_id: editForm.province_id || null,
      name: editForm.name.trim(),
      parade_number: Number(editForm.parade_number),
      representative: editForm.representative?.trim() || "",
    })
    editing.value = false
  } catch (e: any) {
    editErr.value = e?.response?.data?.message || "Error"
  }
}

async function remove(id: number) {
  if (!confirm("¿Eliminar comparsa?")) return
  try {
    await troupes.remove(id)
  } catch (e: any) {
    alert(e?.response?.data?.message || "Error")
  }
}
</script>