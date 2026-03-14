<template>
  <div class="space-y-4">
    <div class="flex items-center justify-between gap-2">
      <h2 class="text-lg font-semibold">Categorías</h2>
      <div class="flex flex-wrap gap-2">
        <button class="px-3 py-2 rounded border" @click="creating=true">Nueva categoría</button>
        <button class="px-3 py-2 rounded border border-red-300 text-red-700 disabled:opacity-50" :disabled="!canCloseAllCategories" @click="closeAll">
          Cerrar todas
        </button>
        <button class="px-3 py-2 rounded border border-emerald-300 text-emerald-700 disabled:opacity-50" :disabled="!canManageSensitive" @click="openAll">
          Abrir todas
        </button>
        <button class="px-3 py-2 rounded bg-gray-900 text-white" @click="st.fetchAll">Refrescar</button>
      </div>
    </div>
    <div v-if="!canManageSensitive || !canCloseAllCategories" class="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
      Solo `admin`, `kaking.choi@cultura.gob.do` y `soporte@cultura.gob.do` pueden editar categorías.
      Los supervisores también pueden usar `Cerrar todas`.
    </div>

    <div v-if="creating" class="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-30">
      <div class="bg-white border rounded-2xl p-5 w-full max-w-2xl">
        <div class="flex items-center justify-between">
          <h3 class="font-semibold">Nueva categoría</h3>
          <button class="px-3 py-2 rounded border" @click="creating=false">Cerrar</button>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3">
          <label class="block md:col-span-1">
            <span class="mb-1 block text-sm font-medium text-slate-700">Nombre de la categoría</span>
            <input v-model="form.name" class="w-full border rounded-lg px-3 py-2" placeholder="Ej: Comparsa tradicional" />
          </label>
          <label class="block md:col-span-1">
            <span class="mb-1 block text-sm font-medium text-slate-700">Provincia</span>
            <select v-model.number="form.province_id" class="w-full border rounded-lg px-3 py-2">
              <option :value="0">-- Sin provincia --</option>
              <option v-for="p in provinces.items" :key="p.id" :value="p.id">{{ p.name }}</option>
            </select>
          </label>
          <label class="block md:col-span-1">
            <span class="mb-1 block text-sm font-medium text-slate-700">Descripción (opcional)</span>
            <input v-model="form.description" class="w-full border rounded-lg px-3 py-2" placeholder="Descripción o alcance de la categoría" />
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
            <th class="p-3">Provincia</th>
            <th class="p-3">Estado</th>
            <th class="p-3">Acciones</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="c in st.items" :key="c.id" class="border-t">
            <td class="p-3 font-medium">{{ c.name }}</td>
            <td class="p-3">{{ c.province?.name || "-" }}</td>
            <td class="p-3">
              <span class="px-2 py-1 rounded text-xs" :class="c.is_closed ? 'bg-green-100 text-green-700':'bg-yellow-100 text-yellow-700'">
                {{ c.is_closed ? "Cerrada" : "Abierta" }}
              </span>
            </td>
            <td class="p-3 flex flex-wrap gap-2">
              <button class="px-3 py-1.5 rounded border" @click="toggleEdit(c)">Editar</button>
              <button class="px-3 py-1.5 rounded border" @click="openAssignJudges(c)">Asignar jurados</button>
              <button class="px-3 py-1.5 rounded border" @click="showRanking(c)">Ranking</button>
              <button class="px-3 py-1.5 rounded bg-gray-900 text-white disabled:opacity-50" :disabled="c.is_closed || !canManageSensitive" @click="closeCat(c)">
                Cerrar
              </button>
              <button class="px-3 py-1.5 rounded bg-red-600 text-white disabled:opacity-50" :disabled="c.is_closed || !canManageSensitive" @click="remove(c.id)">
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
            <span class="mb-1 block text-sm font-medium text-slate-700">Provincia</span>
            <select v-model.number="editForm.province_id" class="w-full border rounded-lg px-3 py-2">
              <option :value="0">-- Sin provincia --</option>
              <option v-for="p in provinces.items" :key="`edit-province-${p.id}`" :value="p.id">{{ p.name }}</option>
            </select>
          </label>
          <label class="block">
            <span class="mb-1 block text-sm font-medium text-slate-700">Descripción</span>
            <input v-model="editForm.description" class="w-full border rounded-lg px-3 py-2" placeholder="Descripción o alcance de la categoría" />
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

    <PasswordConfirmModal
      v-model="securityModalOpen"
      :title="securityTitle"
      :message="securityMessage"
      :loading="securityLoading"
      :error="securityError"
      confirm-label="Autorizar"
      @confirm="confirmSensitiveAction"
    />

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
import { computed, onMounted, reactive, ref } from "vue"
import { useCategoriesStore } from "@/stores/categories"
import { useProvincesStore } from "@/stores/provinces"
import { useAuthStore } from "@/stores/auth"
import PasswordConfirmModal from "@/components/PasswordConfirmModal.vue"

const st = useCategoriesStore()
const provinces = useProvincesStore()
const auth = useAuthStore()

const form = reactive({ name: "", description: "", province_id: 0 })
const err = ref("")
const creating = ref(false)

const editing = ref(false)
const editErr = ref("")
const editId = ref<number | null>(null)
const editForm = reactive({ name: "", description: "", province_id: 0 })

const rankingModal = ref(false)
const rankingTitle = ref("")
const ranking = ref<any[]>([])
const assignJudgesModal = ref(false)
const assignJudgesErr = ref("")
const assignCategoryId = ref<number | null>(null)
const assignCategoryTitle = ref("")
const assignCandidates = ref<any[]>([])
const selectedJudgeIds = ref<number[]>([])
const securityModalOpen = ref(false)
const securityTitle = ref("")
const securityMessage = ref("")
const securityError = ref("")
const securityLoading = ref(false)
const pendingSensitiveAction = ref<null | (() => Promise<void>)>(null)
const canManageSensitive = computed(() => auth.canManageSensitive)
const canCloseAllCategories = computed(() => auth.canCloseAllCategories)

onMounted(async () => {
  await Promise.all([st.fetchAll(), provinces.fetchAll()])
})

async function create() {
  err.value = ""
  try {
    await st.create({ ...form, province_id: form.province_id || null })
    form.name = ""; form.description = ""; form.province_id = 0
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
  editForm.province_id = Number(c.province_id || 0)
  editing.value = true
}

async function saveEdit() {
  editErr.value = ""
  try {
    await st.update(editId.value!, { ...editForm, province_id: editForm.province_id || null })
    editing.value = false
  } catch (e: any) {
    editErr.value = e?.response?.data?.message || "Error actualizando"
  }
}

async function remove(id: number) {
  if (!canManageSensitive.value) return unauthorizedSensitiveAction()
  if (!confirm("¿Eliminar categoría?")) return
  try { await st.remove(id) } catch (e: any) { alert(e?.response?.data?.message || "Error") }
}

async function closeCat(c: any) {
  if (!canManageSensitive.value) return unauthorizedSensitiveAction()
  openSecurityModal(
    "Confirmar cierre de categoría",
    `Escribe tu contraseña para cerrar la categoría "${c.name}". Esto bloqueará votos.`,
    async () => {
      const res = await st.closeCategory(c.id)
      rankingTitle.value = c.name
      ranking.value = res.ranking || []
      rankingModal.value = true
    }
  )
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

async function closeAll() {
  if (!canCloseAllCategories.value) return unauthorizedCloseAll()
  openSecurityModal(
    "Confirmar cierre masivo",
    "Escribe tu contraseña para cerrar todas las categorías abiertas.",
    async () => {
      try {
        const res = await st.closeAllCategories()
        const total = res?.closed_categories?.length || 0
        alert(`Categorías cerradas: ${total}`)
      } catch (e: any) {
        const detailList = (e?.response?.data?.errors || [])
          .map((x: any) => `- ${x.category_name}: ${x.message}`)
          .join("\n")
        const msg = e?.response?.data?.message || "No se pudieron cerrar todas las categorías."
        alert(detailList ? `${msg}\n\n${detailList}` : msg)
      }
    }
  )
}

async function openAll() {
  if (!canManageSensitive.value) return unauthorizedSensitiveAction()
  if (!confirm("¿Abrir todas las categorías cerradas? Esto habilitará edición y votación nuevamente.")) return
  try {
    const res = await st.openAllCategories()
    const total = res?.opened_categories?.length || 0
    alert(`Categorías abiertas: ${total}`)
  } catch (e: any) {
    alert(e?.response?.data?.message || "No se pudieron abrir todas las categorías.")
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

function openSecurityModal(title: string, message: string, action: () => Promise<void>) {
  securityTitle.value = title
  securityMessage.value = message
  securityError.value = ""
  pendingSensitiveAction.value = action
  securityModalOpen.value = true
}

async function confirmSensitiveAction(password: string) {
  if (!pendingSensitiveAction.value) return

  securityLoading.value = true
  securityError.value = ""
  try {
    await auth.confirmPassword(password.trim())
    await pendingSensitiveAction.value()
    securityModalOpen.value = false
    pendingSensitiveAction.value = null
  } catch (e: any) {
    securityError.value = e?.response?.data?.message || e?.response?.data?.error || e?.message || "No se pudo validar la contraseña."
  } finally {
    securityLoading.value = false
  }
}

function unauthorizedSensitiveAction() {
  alert("No tienes permiso para cerrar, abrir o eliminar categorías.")
}

function unauthorizedCloseAll() {
  alert("No tienes permiso para cerrar todas las categorías.")
}
</script>
