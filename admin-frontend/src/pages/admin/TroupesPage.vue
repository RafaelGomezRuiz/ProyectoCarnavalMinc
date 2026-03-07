<template>
  <div class="space-y-4">
    <div class="flex items-center justify-between">
      <h2 class="text-lg font-semibold">Comparsas</h2>
      <button class="px-3 py-2 rounded bg-gray-900 text-white" @click="loadAll">Refrescar</button>
    </div>

    <div class="bg-white border rounded-xl p-4 space-y-3">
      <h3 class="font-semibold">Nueva comparsa</h3>

      <div class="grid grid-cols-1 md:grid-cols-4 gap-3">
        <select v-model.number="form.category_id" class="border rounded-lg px-3 py-2">
          <option :value="0">-- Categoría --</option>
          <option v-for="c in categories.items" :key="c.id" :value="c.id">
            {{ c.name }} {{ c.is_closed ? "(cerrada)" : "" }}
          </option>
        </select>
        <select v-model.number="form.province_id" class="border rounded-lg px-3 py-2">
          <option :value="0">-- Provincia --</option>
          <option v-for="p in provinces.items" :key="p.id" :value="p.id">{{ p.name }}</option>
        </select>

        <input v-model="form.name" class="border rounded-lg px-3 py-2" placeholder="Nombre comparsa" />
        <input v-model.number="form.parade_number" class="border rounded-lg px-3 py-2" type="number" min="1" placeholder="# desfile" />
        <input v-model="form.representative" class="border rounded-lg px-3 py-2" placeholder="Representante (opcional)" />
      </div>

      <button class="px-3 py-2 rounded bg-gray-900 text-white" @click="create">Guardar</button>
      <p v-if="err" class="text-sm text-red-600">{{ err }}</p>
    </div>

    <div class="bg-white border rounded-xl p-4 flex flex-wrap gap-3 items-center">
      <div class="text-sm text-gray-600">Filtro:</div>
      <select v-model.number="filterCategoryId" class="border rounded-lg px-3 py-2">
        <option :value="0">Todas</option>
        <option v-for="c in categories.items" :key="c.id" :value="c.id">{{ c.name }}</option>
      </select>
      <input v-model="q" class="border rounded-lg px-3 py-2" placeholder="Buscar..." />
    </div>

    <div v-if="troupes.loading" class="text-gray-600">Cargando...</div>
    <div v-if="troupes.error" class="text-red-600 text-sm">{{ troupes.error }}</div>

    <div class="bg-white border rounded-xl overflow-hidden">
      <table class="w-full text-sm">
        <thead class="bg-gray-100 text-left">
          <tr>
            <th class="p-3">Categoría</th>
            <th class="p-3">#</th>
            <th class="p-3">Comparsa</th>
            <th class="p-3">Provincia</th>
            <th class="p-3">Representante</th>
            <th class="p-3">Acciones</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="t in filtered" :key="t.id" class="border-t">
            <td class="p-3">{{ t.category?.name || t.category_id }}</td>
            <td class="p-3">{{ t.parade_number }}</td>
            <td class="p-3 font-medium">{{ t.name }}</td>
            <td class="p-3">{{ t.province?.name || "-" }}</td>
            <td class="p-3">{{ t.representative || "-" }}</td>
            <td class="p-3 flex flex-wrap gap-2">
              <button class="px-3 py-1.5 rounded border" @click="openEdit(t)">Editar</button>
              <button class="px-3 py-1.5 rounded bg-red-600 text-white" @click="remove(t.id)">Eliminar</button>
            </td>
          </tr>
          <tr v-if="!troupes.loading && filtered.length === 0">
            <td class="p-3 text-gray-600" colspan="6">Sin comparsas.</td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Modal Edit -->
    <div v-if="editing" class="fixed inset-0 bg-black/40 flex items-center justify-center p-4">
      <div class="bg-white rounded-2xl border w-full max-w-xl p-5">
        <h3 class="font-semibold">Editar comparsa</h3>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3">
          <select v-model.number="editForm.category_id" class="border rounded-lg px-3 py-2">
            <option v-for="c in categories.items" :key="c.id" :value="c.id">
              {{ c.name }} {{ c.is_closed ? "(cerrada)" : "" }}
            </option>
          </select>
          <select v-model.number="editForm.province_id" class="border rounded-lg px-3 py-2">
            <option :value="0">-- Provincia --</option>
            <option v-for="p in provinces.items" :key="`edit-troupe-province-${p.id}`" :value="p.id">{{ p.name }}</option>
          </select>
          <input v-model.number="editForm.parade_number" class="border rounded-lg px-3 py-2" type="number" min="1" />
          <input v-model="editForm.name" class="border rounded-lg px-3 py-2 md:col-span-2" />
          <input v-model="editForm.representative" class="border rounded-lg px-3 py-2 md:col-span-2" />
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
import { useCategoriesStore } from "@/stores/categories"
import { useTroupesStore, type Troupe } from "@/stores/troupes"
import { useProvincesStore } from "@/stores/provinces"

const categories = useCategoriesStore()
const troupes = useTroupesStore()
const provinces = useProvincesStore()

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
