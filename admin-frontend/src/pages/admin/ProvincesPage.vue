<template>
  <div class="space-y-4">
    <div class="flex items-center justify-between gap-2">
      <h2 class="text-lg font-semibold">Provincias</h2>
      <button class="px-3 py-2 rounded bg-gray-900 text-white" @click="st.fetchAll">Refrescar</button>
    </div>

    <div class="bg-white border rounded-xl p-4 space-y-3">
      <h3 class="font-semibold">Nueva provincia</h3>

      <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
        <input v-model="form.name" class="border rounded-lg px-3 py-2" placeholder="Nombre provincia" />
        <input v-model="form.code" class="border rounded-lg px-3 py-2" maxlength="10" placeholder="Código (opcional)" />
        <label class="flex items-center gap-2 text-sm">
          <input type="checkbox" v-model="form.is_active" />
          Activa
        </label>
      </div>

      <button class="px-3 py-2 rounded bg-gray-900 text-white" @click="create">Guardar</button>
      <p v-if="err" class="text-sm text-red-600">{{ err }}</p>
    </div>

    <div class="bg-white border rounded-xl p-4 flex flex-wrap gap-3 items-center">
      <div class="text-sm text-gray-600">Buscar:</div>
      <input v-model="q" class="border rounded-lg px-3 py-2" placeholder="Nombre o código..." />
    </div>

    <div v-if="st.loading" class="text-gray-600">Cargando...</div>
    <div v-if="st.error" class="text-red-600 text-sm">{{ st.error }}</div>

    <div class="bg-white border rounded-xl overflow-hidden">
      <table class="w-full text-sm">
        <thead class="bg-gray-100 text-left">
          <tr>
            <th class="p-3">Provincia</th>
            <th class="p-3">Código</th>
            <th class="p-3">Estado</th>
            <th class="p-3">Acciones</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="p in filtered" :key="p.id" class="border-t">
            <td class="p-3 font-medium">{{ p.name }}</td>
            <td class="p-3">{{ p.code || "-" }}</td>
            <td class="p-3">
              <span class="px-2 py-1 rounded text-xs" :class="p.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-200 text-gray-700'">
                {{ p.is_active ? "Activa" : "Inactiva" }}
              </span>
            </td>
            <td class="p-3 flex flex-wrap gap-2">
              <button class="px-3 py-1.5 rounded border" @click="openEdit(p)">Editar</button>
              <button class="px-3 py-1.5 rounded bg-red-600 text-white" @click="remove(p.id)">Eliminar</button>
            </td>
          </tr>
          <tr v-if="!st.loading && filtered.length === 0">
            <td class="p-3 text-gray-600" colspan="4">Sin provincias.</td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-if="editing" class="fixed inset-0 bg-black/40 flex items-center justify-center p-4">
      <div class="bg-white rounded-2xl border w-full max-w-xl p-5">
        <h3 class="font-semibold">Editar provincia</h3>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-3 mt-3">
          <input v-model="editForm.name" class="border rounded-lg px-3 py-2 md:col-span-2" placeholder="Nombre" />
          <input v-model="editForm.code" class="border rounded-lg px-3 py-2" maxlength="10" placeholder="Código" />
          <label class="flex items-center gap-2 text-sm md:col-span-3">
            <input type="checkbox" v-model="editForm.is_active" />
            Activa
          </label>
        </div>

        <div class="mt-4 flex justify-end gap-2">
          <button class="px-3 py-2 rounded border" @click="editing=false">Cancelar</button>
          <button class="px-3 py-2 rounded bg-gray-900 text-white" @click="saveEdit">Guardar</button>
        </div>
        <p v-if="editErr" class="text-sm text-red-600 mt-2">{{ editErr }}</p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from "vue"
import { useProvincesStore, type Province } from "@/stores/provinces"

const st = useProvincesStore()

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
