<template>
  <div class="space-y-4">
    <div class="flex items-center justify-between gap-2">
      <h2 class="text-lg font-semibold">Categorías</h2>
      <div class="flex flex-wrap gap-2">
        <button class="px-3 py-2 rounded border" @click="creating=true">Nueva categoría</button>
        <button class="px-3 py-2 rounded bg-gray-900 text-white" @click="st.fetchAll">Refrescar</button>
      </div>
    </div>

    <div v-if="creating" class="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-30">
      <div class="bg-white border rounded-2xl p-5 w-full max-w-2xl">
        <div class="flex items-center justify-between">
          <h3 class="font-semibold">Nueva categoría</h3>
          <button class="px-3 py-2 rounded border" @click="creating=false">Cerrar</button>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-3 mt-3">
          <label class="block md:col-span-1">
            <span class="mb-1 block text-sm font-medium text-slate-700">Nombre de la categoría</span>
            <input v-model="form.name" class="w-full border rounded-lg px-3 py-2" placeholder="Ej: Comparsa tradicional" />
          </label>
          <label class="block md:col-span-1">
            <span class="mb-1 block text-sm font-medium text-slate-700">Descripción (opcional)</span>
            <input v-model="form.description" class="w-full border rounded-lg px-3 py-2" placeholder="Descripción o alcance de la categoría" />
          </label>
          <label class="flex items-center gap-2 text-sm md:mt-7">
            <input type="checkbox" v-model="form.allow_vote_edit" />
            Permitir editar votos (si ya envió)
          </label>
        </div>
        <div class="mt-4 flex justify-end gap-2">
          <button class="px-3 py-2 rounded border" @click="creating=false">Cancelar</button>
          <button class="px-3 py-2 rounded bg-gray-900 text-white" @click="create">Guardar</button>
        </div>
        <p v-if="err" class="text-sm text-red-600 mt-2">{{ err }}</p>
      </div>
    </div>

    <div v-if="st.loading" class="text-gray-600">Cargando...</div>
    <div v-if="st.error" class="text-red-600 text-sm">{{ st.error }}</div>

    <div class="bg-white border rounded-xl overflow-hidden">
      <table class="w-full text-sm">
        <thead class="bg-gray-100 text-left">
          <tr>
            <th class="p-3">Nombre</th>
            <th class="p-3">Estado</th>
            <th class="p-3">Editar votos</th>
            <th class="p-3">Acciones</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="c in st.items" :key="c.id" class="border-t">
            <td class="p-3 font-medium">{{ c.name }}</td>
            <td class="p-3">
              <span class="px-2 py-1 rounded text-xs" :class="c.is_closed ? 'bg-green-100 text-green-700':'bg-yellow-100 text-yellow-700'">
                {{ c.is_closed ? "Cerrada" : "Abierta" }}
              </span>
            </td>
            <td class="p-3">{{ c.allow_vote_edit ? "Sí" : "No" }}</td>
            <td class="p-3 flex flex-wrap gap-2">
              <button class="px-3 py-1.5 rounded border" @click="toggleEdit(c)">Editar</button>
              <button class="px-3 py-1.5 rounded border" @click="openAssignJudges(c)">Asignar jurados</button>
              <button class="px-3 py-1.5 rounded border" @click="showRanking(c)">Ranking</button>
              <button class="px-3 py-1.5 rounded bg-gray-900 text-white" :disabled="c.is_closed" @click="closeCat(c)">
                Cerrar
              </button>
              <button class="px-3 py-1.5 rounded bg-red-600 text-white" :disabled="c.is_closed" @click="remove(c.id)">
                Eliminar
              </button>
            </td>
          </tr>
          <tr v-if="!st.loading && st.items.length === 0">
            <td class="p-3 text-gray-600" colspan="4">Sin categorías.</td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Modal simple -->
    <div v-if="editing" class="fixed inset-0 bg-black/40 flex items-center justify-center p-4">
      <div class="bg-white rounded-2xl border w-full max-w-lg p-5">
        <h3 class="font-semibold">Editar categoría</h3>
        <div class="mt-3 space-y-3">
          <label class="block">
            <span class="mb-1 block text-sm font-medium text-slate-700">Nombre de la categoría</span>
            <input v-model="editForm.name" class="w-full border rounded-lg px-3 py-2" placeholder="Ej: Comparsa tradicional" />
          </label>
          <label class="block">
            <span class="mb-1 block text-sm font-medium text-slate-700">Descripción</span>
            <input v-model="editForm.description" class="w-full border rounded-lg px-3 py-2" placeholder="Descripción o alcance de la categoría" />
          </label>
          <label class="flex items-center gap-2 text-sm">
            <input type="checkbox" v-model="editForm.allow_vote_edit" />
            Permitir editar votos (si ya fueron enviados)
          </label>
        </div>
        <div class="mt-4 flex justify-end gap-2">
          <button class="px-3 py-2 rounded border" @click="editing=false">Cancelar</button>
          <button class="px-3 py-2 rounded bg-gray-900 text-white" @click="saveEdit">Guardar</button>
        </div>
        <p v-if="editErr" class="text-sm text-red-600 mt-2">{{ editErr }}</p>
      </div>
    </div>

    <div v-if="assignJudgesModal" class="fixed inset-0 bg-black/40 flex items-center justify-center p-4">
      <div class="bg-white rounded-2xl border w-full max-w-2xl p-5">
        <div class="flex items-center justify-between">
          <h3 class="font-semibold">Asignar jurados: {{ assignCategoryTitle }}</h3>
          <button class="px-3 py-2 rounded border" @click="assignJudgesModal=false">Cerrar</button>
        </div>

        <p class="mt-2 text-sm text-gray-600">Seleccione hasta <b>3 jurados</b> para esta categoría.</p>

        <div class="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[420px] overflow-auto pr-1">
          <label
            v-for="j in assignCandidates"
            :key="j.id"
            class="flex items-start justify-between gap-3 border rounded-xl px-3 py-2"
          >
            <div>
              <div class="font-medium">
                {{ j.name }}
                <span
                  v-if="j.is_president"
                  class="ml-2 inline-flex rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800"
                >
                  Presidente
                </span>
              </div>
              <div class="text-xs text-gray-600 mt-0.5">{{ j.email }}</div>
            </div>
            <input
              type="checkbox"
              :value="j.id"
              v-model="selectedJudgeIds"
              :disabled="isJudgeDisabled(j.id)"
            />
          </label>
        </div>

        <p class="mt-3 text-xs text-gray-500">{{ selectedJudgeIds.length }}/3 seleccionados</p>

        <div class="mt-4 flex justify-end gap-2">
          <button class="px-3 py-2 rounded border" @click="assignJudgesModal=false">Cancelar</button>
          <button class="px-3 py-2 rounded bg-gray-900 text-white" @click="saveAssignJudges">Guardar asignación</button>
        </div>
        <p v-if="assignJudgesErr" class="text-sm text-red-600 mt-2">{{ assignJudgesErr }}</p>
      </div>
    </div>

    <div v-if="rankingModal" class="fixed inset-0 bg-black/40 flex items-center justify-center p-4">
      <div class="bg-white rounded-2xl border w-full max-w-2xl p-5">
        <h3 class="font-semibold">Ranking - {{ rankingTitle }}</h3>
        <div class="mt-3 bg-gray-50 rounded-xl overflow-hidden border">
          <table class="w-full text-sm">
            <thead class="bg-gray-100 text-left">
              <tr>
                <th class="p-3">Pos</th>
                <th class="p-3">#</th>
                <th class="p-3">Comparsa</th>
                <th class="p-3">Total</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="r in ranking" :key="r.troupe_id" class="border-t">
                <td class="p-3">{{ r.position }}</td>
                <td class="p-3">{{ r.parade_number }}</td>
                <td class="p-3">{{ r.troupe_name }}</td>
                <td class="p-3 font-semibold">{{ r.total_score }}</td>
              </tr>
              <tr v-if="ranking.length===0">
                <td class="p-3 text-gray-600" colspan="4">Sin ranking.</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div class="mt-4 flex justify-end">
          <button class="px-3 py-2 rounded border" @click="rankingModal=false">Cerrar</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from "vue"
import { useCategoriesStore } from "@/stores/categories"

const st = useCategoriesStore()

const form = reactive({ name: "", description: "", allow_vote_edit: false })
const err = ref("")
const creating = ref(false)

const editing = ref(false)
const editErr = ref("")
const editId = ref<number | null>(null)
const editForm = reactive({ name: "", description: "", allow_vote_edit: false })

const rankingModal = ref(false)
const rankingTitle = ref("")
const ranking = ref<any[]>([])
const assignJudgesModal = ref(false)
const assignJudgesErr = ref("")
const assignCategoryId = ref<number | null>(null)
const assignCategoryTitle = ref("")
const assignCandidates = ref<any[]>([])
const selectedJudgeIds = ref<number[]>([])

onMounted(() => st.fetchAll())

async function create() {
  err.value = ""
  try {
    await st.create({ ...form })
    form.name = ""; form.description = ""; form.allow_vote_edit = false
    creating.value = false
  } catch (e: any) {
    err.value = e?.response?.data?.message || "Error guardando"
  }
}

function toggleEdit(c: any) {
  editErr.value = ""
  editId.value = c.id
  editForm.name = c.name
  editForm.description = c.description || ""
  editForm.allow_vote_edit = !!c.allow_vote_edit
  editing.value = true
}

async function saveEdit() {
  editErr.value = ""
  try {
    await st.update(editId.value!, { ...editForm })
    editing.value = false
  } catch (e: any) {
    editErr.value = e?.response?.data?.message || "Error actualizando"
  }
}

async function remove(id: number) {
  if (!confirm("¿Eliminar categoría?")) return
  try { await st.remove(id) } catch (e: any) { alert(e?.response?.data?.message || "Error") }
}

async function closeCat(c: any) {
  if (!confirm(`¿Cerrar categoría "${c.name}"? Esto bloqueará votos.`)) return
  try {
    const res = await st.closeCategory(c.id)
    rankingTitle.value = c.name
    ranking.value = res.ranking || []
    rankingModal.value = true
  } catch (e: any) {
    alert(e?.response?.data?.message || "No se pudo cerrar")
  }
}

async function showRanking(c: any) {
  try {
    rankingTitle.value = c.name
    ranking.value = await st.getRanking(c.id)
    rankingModal.value = true
  } catch (e: any) {
    alert(e?.response?.data?.message || "No se pudo cargar ranking")
  }
}

async function openAssignJudges(c: any) {
  assignJudgesErr.value = ""
  assignCategoryId.value = c.id
  assignCategoryTitle.value = c.name
  try {
    const data = await st.getCategoryJudges(c.id)
    assignCandidates.value = data.judges || []
    selectedJudgeIds.value = (data.judge_ids || []).map((x: any) => Number(x))
    assignJudgesModal.value = true
  } catch (e: any) {
    alert(e?.response?.data?.message || "No se pudo cargar jurados")
  }
}

function isJudgeDisabled(judgeId: number) {
  const selected = selectedJudgeIds.value.includes(judgeId)
  return !selected && selectedJudgeIds.value.length >= 3
}

async function saveAssignJudges() {
  assignJudgesErr.value = ""
  try {
    if (!assignCategoryId.value) return
    await st.assignCategoryJudges(
      assignCategoryId.value,
      selectedJudgeIds.value.map((x) => Number(x)).filter((x) => Number.isFinite(x))
    )
    assignJudgesModal.value = false
  } catch (e: any) {
    assignJudgesErr.value = e?.response?.data?.message || "Error asignando jurados"
  }
}
</script>
