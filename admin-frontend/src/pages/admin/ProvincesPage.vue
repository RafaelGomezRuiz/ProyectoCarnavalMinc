<template>
  <div class="space-y-6 w-full">
    
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <h2 class="text-xl font-bold text-slate-800 tracking-tight">Provincias</h2>
      
      <div class="flex items-center gap-3">
        <button 
          class="rounded-lg bg-[#6F42C1] px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#5a369e] focus:ring-2 focus:ring-[#6F42C1]/50" 
          @click="creating = true"
        >
          Nueva provincia
        </button>
        <button 
          class="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 focus:ring-2 focus:ring-slate-200" 
          @click="st.fetchAll"
        >
          Refrescar
        </button>
      </div>
    </div>

    <div class="flex flex-col sm:flex-row sm:items-center gap-4 rounded-xl border border-slate-200 bg-slate-50/50 p-5">
      <span class="text-sm font-bold text-slate-700">Buscar:</span>
      <input v-model="q" class="w-full sm:w-80 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-[#007BFF] focus:ring-2 focus:ring-[#007BFF]/20" placeholder="Nombre de la provincia o código..." />
    </div>

    <div v-if="st.loading" class="flex items-center gap-2 text-sm font-medium text-slate-500">
      <span class="animate-pulse h-2 w-2 rounded-full bg-[#007BFF]"></span> Cargando provincias...
    </div>
    <div v-if="st.error" class="rounded-lg border border-red-200 bg-red-50 p-3 text-sm font-medium text-red-600">
      {{ st.error }}
    </div>

    <div class="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full text-left text-sm text-slate-600">
          <thead class="bg-slate-50 text-slate-900 border-b border-slate-200">
            <tr>
              <th class="px-6 py-4 font-bold tracking-wide">Provincia</th>
              <th class="px-6 py-4 font-bold tracking-wide">Código</th>
              <th class="px-6 py-4 font-bold tracking-wide">Estado</th>
              <th class="px-6 py-4 font-bold tracking-wide">Acciones</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <tr v-for="p in filtered" :key="p.id" class="transition-colors hover:bg-slate-50/50">
              <td class="px-6 py-4 font-semibold text-slate-900">{{ p.name }}</td>
              <td class="px-6 py-4 font-mono text-slate-500">{{ p.code || "-" }}</td>
              <td class="px-6 py-4">
                <span class="inline-flex rounded-full px-2.5 py-1 text-xs font-semibold" 
                      :class="p.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'">
                  {{ p.is_active ? "Activa" : "Inactiva" }}
                </span>
              </td>
              <td class="px-6 py-4">
                <div class="flex flex-wrap gap-2">
                  <div class="flex items-center gap-2">
                    <button class="rounded-md border border-[#E0B50F]/30 bg-white p-1.5 text-[#E0B50F] hover:bg-[#E0B50F]/10 transition" title="Editar provincia" @click="openEdit(p)">
                      <svg class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L6.832 19.82a4.5 4.5 0 01-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 011.13-1.897L16.863 4.487zm0 0L19.5 7.125" /></svg>
                    </button>

                    <button class="rounded-md bg-red-600 p-1.5 text-white hover:bg-red-700 transition" title="Eliminar provincia" @click="remove(p.id)">
                      <svg class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-4v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                      </button>
                  </div>
                </div>
              </td>
            </tr>
            <tr v-if="!st.loading && filtered.length === 0">
              <td class="px-6 py-8 text-center text-slate-500 font-medium" colspan="4">No se encontraron provincias.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div v-if="creating" class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <div class="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
        <div class="mb-5 flex items-center justify-between border-b border-slate-100 pb-4">
          <h3 class="text-lg font-bold text-slate-800">Nueva provincia</h3>
          <button class="text-slate-400 hover:text-slate-600" @click="creating=false">✕</button>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label class="block md:col-span-2">
            <span class="mb-1.5 block text-sm font-semibold text-slate-700">Nombre de la provincia</span>
            <input v-model="form.name" class="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm outline-none transition focus:border-[#007BFF] focus:bg-white" placeholder="Ej: Distrito Nacional" />
          </label>
          
          <label class="block md:col-span-1">
            <span class="mb-1.5 block text-sm font-semibold text-slate-700">Código (opcional)</span>
            <input v-model="form.code" class="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm outline-none transition focus:border-[#007BFF] focus:bg-white" maxlength="10" placeholder="Ej: DN" />
          </label>

          <div class="flex items-center md:col-span-1 pt-6">
            <label class="flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700">
              <input type="checkbox" v-model="form.is_active" class="h-5 w-5 rounded border-slate-300 text-[#007BFF] focus:ring-[#007BFF]" />
              Provincia Activa
            </label>
          </div>
        </div>

        <p v-if="err" class="mt-4 text-sm font-medium text-red-600">{{ err }}</p>

        <div class="mt-6 flex justify-end gap-3 pt-4 border-t border-slate-100">
          <button class="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50" @click="creating=false">Cancelar</button>
          <button class="rounded-lg bg-[#6F42C1] px-4 py-2 text-sm font-medium text-white hover:bg-[#5a369e]" @click="create">Guardar provincia</button>
        </div>
      </div>
    </div>

    <div v-if="editing" class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <div class="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
        <div class="mb-5 flex items-center justify-between border-b border-slate-100 pb-4">
          <h3 class="text-lg font-bold text-slate-800">Editar provincia</h3>
          <button class="text-slate-400 hover:text-slate-600" @click="editing=false">✕</button>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label class="block md:col-span-2">
            <span class="mb-1.5 block text-sm font-semibold text-slate-700">Nombre de la provincia</span>
            <input v-model="editForm.name" class="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm outline-none transition focus:border-[#007BFF] focus:bg-white" />
          </label>
          
          <label class="block md:col-span-1">
            <span class="mb-1.5 block text-sm font-semibold text-slate-700">Código</span>
            <input v-model="editForm.code" class="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm outline-none transition focus:border-[#007BFF] focus:bg-white" maxlength="10" />
          </label>

          <div class="flex items-center md:col-span-1 pt-6">
            <label class="flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700">
              <input type="checkbox" v-model="editForm.is_active" class="h-5 w-5 rounded border-slate-300 text-[#007BFF] focus:ring-[#007BFF]" />
              Provincia Activa
            </label>
          </div>
        </div>

        <p v-if="editErr" class="mt-4 text-sm font-medium text-red-600">{{ editErr }}</p>

        <div class="mt-6 flex justify-end gap-3 pt-4 border-t border-slate-100">
          <button class="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50" @click="editing=false">Cancelar</button>
          <button class="rounded-lg bg-[#007BFF] px-4 py-2 text-sm font-medium text-white hover:bg-[#0069d9]" @click="saveEdit">Actualizar provincia</button>
        </div>
      </div>
    </div>
    
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from "vue"
import { useProvincesStore, type Province } from "@/stores/provinces"

const st = useProvincesStore()

// Variable para controlar el modal de creación
const creating = ref(false)

const form = reactive({ name: "", code: "", is_active: true })
const err = ref("")
const q = ref("")

const editing = ref(false)
const editErr = ref("")
const editId = ref<number | null>(null)
const editForm = reactive({ name: "", code: "", is_active: true })

onMounted(() => st.fetchAll())

const filtered = computed(() => {
  const s = q.value.trim().toLowerCase()
  if (!s) return st.items
  return st.items.filter((p) => p.name.toLowerCase().includes(s) || (p.code || "").toLowerCase().includes(s))
})

async function create() {
  err.value = ""
  try {
    if (!form.name.trim()) throw new Error("El nombre es requerido")
    await st.create({
      name: form.name.trim(),
      code: form.code.trim() || undefined,
      is_active: form.is_active,
    })
    form.name = ""
    form.code = ""
    form.is_active = true
    creating.value = false // Cierra el modal al tener éxito
  } catch (e: any) {
    err.value = e?.response?.data?.message || e?.message || "Error"
  }
}

function openEdit(p: Province) {
  editErr.value = ""
  editId.value = p.id
  editForm.name = p.name
  editForm.code = p.code || ""
  editForm.is_active = !!p.is_active
  editing.value = true
}

async function saveEdit() {
  editErr.value = ""
  try {
    await st.update(editId.value!, {
      name: editForm.name.trim(),
      code: editForm.code.trim() || "",
      is_active: !!editForm.is_active,
    })
    editing.value = false
  } catch (e: any) {
    editErr.value = e?.response?.data?.message || "Error"
  }
}

async function remove(id: number) {
  if (!confirm("¿Eliminar provincia?")) return
  try {
    await st.remove(id)
  } catch (e: any) {
    alert(e?.response?.data?.message || "Error")
  }
}
</script>