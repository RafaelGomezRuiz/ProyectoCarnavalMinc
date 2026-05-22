<template>
  <div class="space-y-6 w-full">
    
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <h2 class="text-xl font-bold text-slate-800 tracking-tight">Categorías</h2>
      
      <div class="flex flex-wrap items-center gap-3">
        <button 
          class="rounded-lg bg-[#6F42C1] px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#5a369e] focus:ring-2 focus:ring-[#6F42C1]/50" 
          @click="creating=true"
        >
          Nueva categoría
        </button>
        
        <button 
          class="rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm font-medium text-red-600 transition hover:bg-red-100 disabled:opacity-50" 
          :disabled="!canCloseAllCategories" 
          @click="closeAll"
        >
          Cerrar todas
        </button>
        
        <button 
          class="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm font-medium text-emerald-600 transition hover:bg-emerald-100 disabled:opacity-50" 
          :disabled="!canManageSensitive" 
          @click="openAll"
        >
          Abrir todas
        </button>
        
        <button 
          class="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 focus:ring-2 focus:ring-slate-200" 
          @click="st.fetchAll"
        >
          Refrescar
        </button>
      </div>
    </div>

    <div v-if="!canManageSensitive || !canCloseAllCategories" class="flex items-start gap-3 rounded-xl border border-[#E0B50F]/30 bg-[#E0B50F]/5 p-4 text-sm text-slate-700">
      <span class="text-[#E0B50F] text-lg">⚠️</span>
      <div>
        <p>Solo <b>admin</b>, <code>kaking.choi@cultura.gob.do</code> y <code>soporte@cultura.gob.do</code> pueden editar categorías.</p>
        <p class="mt-1">Los supervisores también pueden usar <span class="font-semibold">Cerrar todas</span>.</p>
      </div>
    </div>

    <div v-if="st.loading" class="flex items-center gap-2 text-sm font-medium text-slate-500">
      <span class="animate-pulse h-2 w-2 rounded-full bg-[#007BFF]"></span> Cargando...
    </div>
    <div v-if="st.error" class="rounded-lg border border-red-200 bg-red-50 p-3 text-sm font-medium text-red-600">
      {{ st.error }}
    </div>

    <div class="rounded-xl border border-slate-200 shadow-sm overflow-hidden bg-white">
      <div class="overflow-x-auto">
        <table class="w-full text-left text-sm text-slate-600">
          <thead class="bg-slate-50 text-slate-900 border-b border-slate-200">
            <tr>
              <th class="px-6 py-4 font-bold tracking-wide">Nombre</th>
              <th class="px-6 py-4 font-bold tracking-wide">Provincia</th>
              <th class="px-6 py-4 font-bold tracking-wide">Estado</th>
              <th class="px-6 py-4 font-bold tracking-wide">Acciones</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <tr v-for="c in st.items" :key="c.id" class="transition-colors hover:bg-slate-50/50">
              <td class="px-6 py-4 font-semibold text-slate-900">{{ c.name }}</td>
              <td class="px-6 py-4">{{ c.province?.name || "-" }}</td>
              <td class="px-6 py-4">
                <span class="inline-flex rounded-full px-2.5 py-1 text-xs font-semibold" 
                      :class="c.is_closed ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'">
                  {{ c.is_closed ? "Cerrada" : "Abierta" }}
                </span>
              </td>
              <td class="px-6 py-4">
                <div class="flex items-center gap-2">
  <button class="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-[#007BFF] hover:bg-blue-50 transition" @click="openAssignJudges(c)">
    Asignar jurados
  </button>
  <button class="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition" @click="showRanking(c)">
    Ranking
  </button>
  <button class="rounded-md bg-slate-800 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-900 disabled:opacity-50 transition" :disabled="c.is_closed || !canManageSensitive" @click="closeCat(c)">
    Cerrar
  </button>

  <button class="rounded-md border border-[#E0B50F]/30 bg-white p-1.5 text-[#E0B50F] hover:bg-[#E0B50F]/10 transition" title="Editar categoría" @click="toggleEdit(c)">
    <svg class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L6.832 19.82a4.5 4.5 0 01-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 011.13-1.897L16.863 4.487zm0 0L19.5 7.125" /></svg>
  </button>

  <button class="rounded-md bg-red-600 p-1.5 text-white hover:bg-red-700 disabled:opacity-50 transition" :disabled="c.is_closed || !canManageSensitive" title="Eliminar categoría" @click="remove(c.id)">
    <svg class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-4v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
  </button>
</div>
              </td>
            </tr>
            <tr v-if="!st.loading && st.items.length === 0">
              <td class="px-6 py-8 text-center text-slate-500 font-medium" colspan="4">Sin categorías registradas.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div v-if="creating" class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <div class="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-xl">
        <div class="mb-5 flex items-center justify-between border-b border-slate-100 pb-4">
          <h3 class="text-lg font-bold text-slate-800">Nueva categoría</h3>
          <button class="text-slate-400 hover:text-slate-600" @click="creating=false">✕</button>
        </div>

        <div class="grid grid-cols-1 gap-5 md:grid-cols-2">
          <label class="block md:col-span-1">
            <span class="mb-1.5 block text-sm font-semibold text-slate-700">Nombre de la categoría</span>
            <input v-model="form.name" class="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm outline-none transition focus:border-[#007BFF] focus:bg-white focus:ring-2 focus:ring-[#007BFF]/20" placeholder="Ej: Comparsa tradicional" />
          </label>
          <label class="block md:col-span-1">
            <span class="mb-1.5 block text-sm font-semibold text-slate-700">Provincia</span>
            <select v-model.number="form.province_id" class="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm outline-none transition focus:border-[#007BFF] focus:bg-white focus:ring-2 focus:ring-[#007BFF]/20">
              <option :value="0">-- Sin provincia --</option>
              <option v-for="p in provinces.items" :key="p.id" :value="p.id">{{ p.name }}</option>
            </select>
          </label>
          <label class="block md:col-span-2">
            <span class="mb-1.5 block text-sm font-semibold text-slate-700">Descripción (opcional)</span>
            <input v-model="form.description" class="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm outline-none transition focus:border-[#007BFF] focus:bg-white focus:ring-2 focus:ring-[#007BFF]/20" placeholder="Descripción o alcance de la categoría" />
          </label>
        </div>
        
        <p v-if="err" class="mt-4 text-sm font-medium text-red-600">{{ err }}</p>
        
        <div class="mt-6 flex justify-end gap-3 pt-4 border-t border-slate-100">
          <button class="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50" @click="creating=false">Cancelar</button>
          <button class="rounded-lg bg-[#6F42C1] px-4 py-2 text-sm font-medium text-white hover:bg-[#5a369e]" @click="create">Guardar categoría</button>
        </div>
      </div>
    </div>

    <div v-if="editing" class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <div class="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
        <div class="mb-5 flex items-center justify-between border-b border-slate-100 pb-4">
          <h3 class="text-lg font-bold text-slate-800">Editar categoría</h3>
          <button class="text-slate-400 hover:text-slate-600" @click="editing=false">✕</button>
        </div>

        <div class="space-y-4">
          <label class="block">
            <span class="mb-1.5 block text-sm font-semibold text-slate-700">Nombre de la categoría</span>
            <input v-model="editForm.name" class="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm outline-none transition focus:border-[#007BFF] focus:bg-white" />
          </label>
          <label class="block">
            <span class="mb-1.5 block text-sm font-semibold text-slate-700">Provincia</span>
            <select v-model.number="editForm.province_id" class="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm outline-none transition focus:border-[#007BFF] focus:bg-white">
              <option :value="0">-- Sin provincia --</option>
              <option v-for="p in provinces.items" :key="`edit-province-${p.id}`" :value="p.id">{{ p.name }}</option>
            </select>
          </label>
          <label class="block">
            <span class="mb-1.5 block text-sm font-semibold text-slate-700">Descripción</span>
            <input v-model="editForm.description" class="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm outline-none transition focus:border-[#007BFF] focus:bg-white" />
          </label>
        </div>
        
        <p v-if="editErr" class="mt-4 text-sm font-medium text-red-600">{{ editErr }}</p>
        
        <div class="mt-6 flex justify-end gap-3 pt-4 border-t border-slate-100">
          <button class="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50" @click="editing=false">Cancelar</button>
          <button class="rounded-lg bg-[#007BFF] px-4 py-2 text-sm font-medium text-white hover:bg-[#0069d9]" @click="saveEdit">Actualizar</button>
        </div>
      </div>
    </div>

    <div v-if="assignJudgesModal" class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <div class="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-xl">
        <div class="mb-4 flex items-center justify-between border-b border-slate-100 pb-4">
          <h3 class="text-lg font-bold text-slate-800">Asignar jurados: <span class="text-[#007BFF]">{{ assignCategoryTitle }}</span></h3>
          <button class="text-slate-400 hover:text-slate-600" @click="assignJudgesModal=false">✕</button>
        </div>

        <div class="mb-4 rounded-lg bg-blue-50 px-4 py-3 text-sm text-blue-800 border border-blue-100">
          Seleccione hasta <b>3 jurados</b> para esta categoría.
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[350px] overflow-y-auto pr-2 custom-scrollbar">
          <label
            v-for="j in assignCandidates"
            :key="j.id"
            class="flex items-center justify-between gap-3 rounded-xl border border-slate-200 px-4 py-3 transition hover:border-[#007BFF]/50 hover:bg-blue-50/30 cursor-pointer"
            :class="{'border-[#007BFF] bg-blue-50/50 ring-1 ring-[#007BFF]': selectedJudgeIds.includes(j.id), 'opacity-60': isJudgeDisabled(j.id)}"
          >
            <div>
              <div class="font-semibold text-slate-800">
                {{ j.name }}
                <span v-if="j.is_president" class="ml-2 inline-flex rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-700">
                  Presidente
                </span>
              </div>
              <div class="text-xs text-slate-500 mt-0.5">{{ j.email }}</div>
            </div>
            <input
              type="checkbox"
              :value="j.id"
              v-model="selectedJudgeIds"
              :disabled="isJudgeDisabled(j.id)"
              class="h-5 w-5 rounded border-slate-300 text-[#007BFF] focus:ring-[#007BFF]"
            />
          </label>
        </div>

        <div class="mt-4 flex items-center justify-between pt-4 border-t border-slate-100">
          <p class="text-sm font-medium" :class="selectedJudgeIds.length === 3 ? 'text-emerald-600' : 'text-slate-500'">
            {{ selectedJudgeIds.length }}/3 seleccionados
          </p>
          <div class="flex gap-3">
            <button class="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50" @click="assignJudgesModal=false">Cancelar</button>
            <button class="rounded-lg bg-[#007BFF] px-4 py-2 text-sm font-medium text-white hover:bg-[#0069d9]" @click="saveAssignJudges">Guardar asignación</button>
          </div>
        </div>
        <p v-if="assignJudgesErr" class="mt-3 text-sm font-medium text-red-600">{{ assignJudgesErr }}</p>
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

    <div v-if="rankingModal" class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <div class="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-xl">
        <div class="mb-5 flex items-center justify-between border-b border-slate-100 pb-4">
          <h3 class="text-lg font-bold text-slate-800">Ranking - <span class="text-[#6F42C1]">{{ rankingTitle }}</span></h3>
          <button class="text-slate-400 hover:text-slate-600" @click="rankingModal=false">✕</button>
        </div>
        
        <div class="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <table class="w-full text-left text-sm text-slate-600">
            <thead class="bg-slate-50 text-slate-900 border-b border-slate-200">
              <tr>
                <th class="px-4 py-3 font-bold">Pos</th>
                <th class="px-4 py-3 font-bold">#</th>
                <th class="px-4 py-3 font-bold">Comparsa</th>
                <th class="px-4 py-3 font-bold">Total</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              <tr v-for="r in ranking" :key="r.troupe_id" class="hover:bg-slate-50">
                <td class="px-4 py-3 font-semibold text-slate-900">{{ r.position }}</td>
                <td class="px-4 py-3">{{ r.parade_number }}</td>
                <td class="px-4 py-3">{{ r.troupe_name }}</td>
                <td class="px-4 py-3 font-bold text-[#6F42C1]">{{ r.total_score }}</td>
              </tr>
              <tr v-if="ranking.length===0">
                <td class="px-4 py-6 text-center text-slate-500" colspan="4">Sin ranking calculado.</td>
              </tr>
            </tbody>
          </table>
        </div>
        
        <div class="mt-6 flex justify-end pt-4 border-t border-slate-100">
          <button class="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50" @click="rankingModal=false">Cerrar</button>
        </div>
      </div>
    </div>

  </div>
</template>

<script setup lang="ts">
// (Mantuve el script 100% igual que el tuyo, solo cambié el HTML/Tailwind)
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

<style scoped>
/* Agregué el custom-scrollbar para el modal de jurados, para que no se vea el scroll feo nativo */
.custom-scrollbar::-webkit-scrollbar {
  width: 6px;
}
.custom-scrollbar::-webkit-scrollbar-track {
  background: #f8fafc; /* slate-50 */
  border-radius: 4px;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background-color: #cbd5e1; /* slate-300 */
  border-radius: 4px;
}
</style>