<template>
  <div class="space-y-6 w-full">
    
    <div class="rounded-xl border border-[#E0B50F]/20 bg-[#E0B50F]/5 px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
  <div class="text-sm text-slate-700 font-medium">
    <span class="font-bold text-[#B48608] uppercase tracking-wide mr-1">Presidencia del jurado:</span>
    <span v-if="presidentJudge" class="text-slate-900 font-bold">
      {{ presidentJudge.name }} 
      <span class="text-slate-500 font-normal ml-1">({{ presidentJudge.email }})</span>
    </span>
    <span v-else class="text-slate-500 italic">Aún no se ha seleccionado presidente.</span>
  </div>

  <button
    v-if="presidentJudge"
    class="flex-shrink-0 rounded-lg border border-[#E0B50F]/30 bg-white px-4 py-2 text-xs font-bold text-[#B48608] transition hover:bg-[#E0B50F]/10 shadow-sm"
    @click="clearPresident"
  >
    Quitar presidente
  </button>
</div>

    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <h2 class="text-xl font-bold text-slate-800 tracking-tight">Jurados</h2>
      <div class="flex flex-wrap gap-3">
        <button class="rounded-lg bg-[#6F42C1] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#5a369e]" @click="creating=true">Crear jurado</button>
        <button class="rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm font-medium text-red-600 transition hover:bg-red-100 disabled:opacity-50" :disabled="!canManageSensitive" @click="resetAllVotes">
          Resetear todos los votos
        </button>
        <button class="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50" @click="loadAll">Refrescar</button>
      </div>
    </div>

    <div v-if="!canManageSensitive" class="flex items-start gap-3 rounded-xl border border-[#E0B50F]/30 bg-[#E0B50F]/5 p-4 text-sm text-slate-700">
      <span class="text-[#E0B50F] text-lg">⚠️</span>
      <p>Solo <b>admin</b>, <code>kaking.choi@cultura.gob.do</code> y <code>soporte@cultura.gob.do</code> pueden resetear o eliminar jurados.</p>
    </div>

    <div v-if="st.loading" class="text-sm text-slate-500 font-medium">Cargando jurados...</div>
    <div v-if="assignSuccess" class="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">{{ assignSuccess }}</div>
    <div v-if="st.error" class="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600">{{ st.error }}</div>

    <div class="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full text-left text-sm text-slate-600">
          <thead class="bg-slate-50 text-slate-900 border-b border-slate-200">
            <tr>
              <th class="px-6 py-4 font-bold tracking-wide">Jurado</th>
              <th class="px-6 py-4 font-bold tracking-wide">Email</th>
              <th class="px-6 py-4 font-bold tracking-wide">Rol</th>
              <th class="px-6 py-4 font-bold tracking-wide">Acciones</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <tr v-for="j in st.judges" :key="j.id" class="transition-colors hover:bg-slate-50/50">
              <td class="px-6 py-4 font-semibold text-slate-900">
                {{ j.name }}
                <span v-if="j.is_president" class="ml-2 inline-flex rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold uppercase text-amber-800">
                  Presidente
                </span>
              </td>
              <td class="px-6 py-4 text-slate-500">{{ j.email }}</td>
              <td class="px-6 py-4 whitespace-nowrap">
                <button 
                  class="rounded-lg border px-3 py-1.5 text-xs font-semibold transition"
                  :class="j.is_president ? 'border-[#E0B50F] bg-[#E0B50F]/10 text-[#B48608]' : 'border-slate-200 hover:bg-slate-50'"
                  @click="selectPresident(j)"
                >
                  {{ j.is_president ? "Presidente actual" : "Definir presidente" }}
                </button>
              </td>
              <td class="px-6 py-4 whitespace-nowrap">
                <div class="flex items-center gap-2">
                  <button class="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-[#007BFF] hover:bg-blue-50 transition" @click="openAssign(j.id, j.name)">
                    Asignar categorías
                  </button>

                  <button class="rounded-md border border-red-200 bg-red-50/50 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50 transition" :disabled="!canManageSensitive" @click="resetVotes(j)">
                    Resetear votos
                  </button>

                  <button 
                    class="rounded-md border border-[#E0B50F]/30 bg-white p-1.5 text-[#E0B50F] hover:bg-[#E0B50F]/10 transition" 
                    title="Editar jurado" 
                    @click="openEdit(j)"
                  >
                    <svg class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L6.832 19.82a4.5 4.5 0 01-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 011.13-1.897L16.863 4.487zm0 0L19.5 7.125" />
                    </svg>
                  </button>

                  <button 
                    class="rounded-md bg-red-600 p-1.5 text-white hover:bg-red-700 disabled:opacity-40 transition" 
                    :disabled="!canManageSensitive" 
                    title="Eliminar jurado" 
                    @click="removeJudge(j)"
                  >
                    <svg class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-4v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </div>
              </td>
            </tr>
            <tr v-if="!st.loading && st.judges.length === 0">
              <td class="px-6 py-8 text-center text-slate-500 font-medium" colspan="4">No se encontraron jurados registrados.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
    <p v-if="presidentActionErr" class="text-sm text-red-600 font-medium">{{ presidentActionErr }}</p>

    <div v-if="creating" class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <div class="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-xl">
        <div class="mb-5 flex items-center justify-between border-b border-slate-100 pb-4">
          <h3 class="text-lg font-bold text-slate-800">Crear jurado</h3>
          <button class="text-slate-400 hover:text-slate-600" @click="creating=false">✕</button>
        </div>

        <div class="grid grid-cols-1 gap-4 md:grid-cols-3">
          <label class="block">
            <span class="mb-1.5 block text-sm font-semibold text-slate-700">Nombre</span>
            <input v-model="form.name" class="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm outline-none transition focus:border-[#007BFF] focus:bg-white" placeholder="Ej: Juan Pérez" />
          </label>
          <label class="block">
            <span class="mb-1.5 block text-sm font-semibold text-slate-700">Email</span>
            <input v-model="form.email" class="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm outline-none transition focus:border-[#007BFF] focus:bg-white" placeholder="Ej: juan@cultura.gob.do" type="email" />
          </label>
          <label class="block">
            <span class="mb-1.5 block text-sm font-semibold text-slate-700">Contraseña</span>
            <input v-model="form.password" class="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm outline-none transition focus:border-[#007BFF] focus:bg-white" placeholder="Contraseña segura" type="password" />
          </label>
        </div>

        <p v-if="err" class="mt-4 text-sm font-medium text-red-600">{{ err }}</p>

        <div class="mt-6 flex justify-end gap-3 pt-4 border-t border-slate-100">
          <button class="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50" @click="creating=false">Cancelar</button>
          <button class="rounded-lg bg-[#6F42C1] px-4 py-2 text-sm font-medium text-white hover:bg-[#5a369e]" @click="createJudge">Guardar jurado</button>
        </div>
      </div>
    </div>

    <div v-if="editing" class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <div class="w-full max-w-xl rounded-2xl bg-white p-6 shadow-xl">
        <div class="mb-5 flex items-center justify-between border-b border-slate-100 pb-4">
          <h3 class="text-lg font-bold text-slate-800">Editar jurado</h3>
          <button class="text-slate-400 hover:text-slate-600" @click="editing=false">✕</button>
        </div>

        <div class="space-y-4">
          <label class="block">
            <span class="mb-1.5 block text-sm font-semibold text-slate-700">Nombre</span>
            <input v-model="editForm.name" class="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm outline-none transition focus:border-[#007BFF] focus:bg-white" />
          </label>
          <label class="block">
            <span class="mb-1.5 block text-sm font-semibold text-slate-700">Email</span>
            <input v-model="editForm.email" class="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm outline-none transition focus:border-[#007BFF] focus:bg-white" type="email" />
          </label>
          <label class="block">
            <span class="mb-1.5 block text-sm font-semibold text-slate-700">Nueva contraseña (opcional)</span>
            <input v-model="editForm.password" class="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm outline-none transition focus:border-[#007BFF] focus:bg-white" placeholder="Llenar solo si cambia la clave" type="password" />
            <p class="mt-1.5 text-xs text-slate-500">Solo completa este campo si deseas cambiar la contraseña del jurado.</p>
          </label>
        </div>

        <p v-if="editErr" class="mt-4 text-sm font-medium text-red-600">{{ editErr }}</p>

        <div class="mt-6 flex justify-end gap-3 pt-4 border-t border-slate-100">
          <button class="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50" @click="editing=false">Cancelar</button>
          <button class="rounded-lg bg-[#007BFF] px-4 py-2 text-sm font-medium text-white hover:bg-[#0069d9]" @click="saveEdit">Guardar cambios</button>
        </div>
      </div>
    </div>

    <div v-if="assigning" class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <div class="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-xl">
        <div class="mb-4 flex items-center justify-between border-b border-slate-100 pb-4">
          <h3 class="text-lg font-bold text-slate-800">Asignar categorías: <span class="text-[#007BFF]">{{ assignJudgeName }}</span></h3>
          <button class="text-slate-400 hover:text-slate-600" @click="assigning=false">✕</button>
        </div>

        <div class="mb-4 rounded-lg bg-blue-50 px-4 py-3 text-sm text-blue-800 border border-blue-100">
          Regla: <b>máximo 3 jurados por categoría</b> (validado en UI).
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[350px] overflow-y-auto pr-2 custom-scrollbar">
          <label
            v-for="c in st.categories"
            :key="c.id"
            class="flex items-center justify-between gap-3 rounded-xl border border-slate-200 px-4 py-3 transition hover:border-[#007BFF]/50 hover:bg-blue-50/30 cursor-pointer"
            :class="{'border-[#007BFF] bg-blue-50/50 ring-1 ring-[#007BFF]': selectedCategoryIds.includes(c.id), 'opacity-60': isDisabledCategory(c.id)}"
          >
            <div>
              <div class="font-semibold text-slate-800">{{ c.name }}</div>
              <div class="text-xs font-medium text-slate-500 mt-0.5">
                Asignados (UI): {{ assignedCount(c.id) }}/3
                <span v-if="c.is_closed" class="ml-2 text-emerald-600 font-bold">(cerrada)</span>
              </div>
            </div>

            <input
              type="checkbox"
              :value="c.id"
              v-model="selectedCategoryIds"
              :disabled="isDisabledCategory(c.id)"
              class="h-5 w-5 rounded border-slate-300 text-[#007BFF] focus:ring-[#007BFF]"
            />
          </label>
        </div>

        <p v-if="assignErr" class="mt-4 text-sm font-medium text-red-600">{{ assignErr }}</p>

        <div class="mt-6 flex justify-end gap-3 pt-4 border-t border-slate-100">
          <button class="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50" @click="assigning=false">Cancelar</button>
          <button class="rounded-lg bg-[#007BFF] px-4 py-2 text-sm font-medium text-white hover:bg-[#0069d9]" @click="saveAssign">
            Guardar asignación
          </button>
        </div>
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
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from "vue"
import { useJudgesStore } from "@/stores/judges"
import { useAuthStore } from "@/stores/auth"
import PasswordConfirmModal from "@/components/PasswordConfirmModal.vue"

const st = useJudgesStore()
const auth = useAuthStore()

const form = reactive({ name: "", email: "", password: "" })
const err = ref("")
const creating = ref(false)

const assigning = ref(false)
const assignErr = ref("")
const assignSuccess = ref("")
const assignJudgeId = ref<number | null>(null)
const assignJudgeName = ref("")
const selectedCategoryIds = ref<number[]>([])
const editing = ref(false)
const editErr = ref("")
const editJudgeId = ref<number | null>(null)
const editForm = reactive({ name: "", email: "", password: "" })

const uiAssignments = ref<Record<number, number[]>>({})
const presidentActionErr = ref("")
const securityModalOpen = ref(false)
const securityTitle = ref("")
const securityMessage = ref("")
const securityError = ref("")
const securityLoading = ref(false)
const pendingSensitiveAction = ref<null | (() => Promise<void>)>(null)

const presidentJudge = computed(() => st.judges.find((j) => j.is_president) ?? auth.president)
const canManageSensitive = computed(() => auth.canManageSensitive)

onMounted(loadAll)

async function loadAll() {
  await st.fetchJudges()
  await st.fetchCategories()
  await auth.fetchPresident()
}

async function createJudge() {
  err.value = ""
  try {
    await st.createJudge({ ...form })
    form.name = ""; form.email = ""; form.password = ""
    creating.value = false
  } catch (e: any) {
    err.value = e?.response?.data?.message || "Error creando jurado"
  }
}

function openEdit(judge: { id: number; name: string; email: string }) {
  editErr.value = ""
  editJudgeId.value = judge.id
  editForm.name = judge.name
  editForm.email = judge.email
  editForm.password = ""
  editing.value = true
}

async function saveEdit() {
  editErr.value = ""
  try {
    if (!editJudgeId.value) return
    await st.updateJudge(editJudgeId.value, {
      name: editForm.name.trim(),
      email: editForm.email.trim(),
      ...(editForm.password.trim() ? { password: editForm.password } : {}),
    })
    editing.value = false
  } catch (e: any) {
    editErr.value = e?.response?.data?.message || "Error actualizando jurado"
  }
}

async function selectPresident(judge: { id: number; name: string; email: string; is_president?: boolean }) {
  if (judge.is_president) return
  presidentActionErr.value = ""
  try {
    await st.setPresident(judge.id)
    await auth.fetchPresident()
  } catch (e: any) {
    presidentActionErr.value = e?.response?.data?.message || "Error definiendo presidente"
  }
}

async function clearPresident() {
  presidentActionErr.value = ""
  try {
    await st.clearPresident()
    auth.president = null
  } catch (e: any) {
    presidentActionErr.value = e?.response?.data?.message || "Error quitando presidente"
  }
}

async function resetVotes(judge: { id: number; name: string }) {
  if (!canManageSensitive.value) return unauthorizedSensitiveAction()
  openSecurityModal(
    "Confirmar reseteo de votos",
    `Escribe tu contraseña para resetear todos los votos de ${judge.name}.`,
    async () => {
      const res = await st.resetJudgeVotes(judge.id)
      alert(`${res.message}\nVotos reseteados: ${res.votes_reset}`)
    }
  )
}

async function resetAllVotes() {
  if (!canManageSensitive.value) return unauthorizedSensitiveAction()
  openSecurityModal(
    "Confirmar reseteo global",
    "Escribe tu contraseña para resetear TODOS los votos del sistema.",
    async () => {
      const res = await st.resetAllVotes()
      alert(`${res.message}\nVotos reseteados: ${res.votes_reset}`)
    }
  )
}

function removeJudge(judge: { id: number; name: string }) {
  if (!canManageSensitive.value) return unauthorizedSensitiveAction()
  openSecurityModal(
    "Confirmar eliminación de jurado",
    `Escribe tu contraseña para eliminar al jurado ${judge.name}. Esta acción también borra sus votos y asignaciones.`,
    async () => {
      try {
        const res = await st.removeJudge(judge.id)
        alert(res.message)
        if (auth.president?.id === judge.id) auth.president = null
      } catch (e: any) {
        if (e?.code === "ECONNABORTED" || String(e?.message || "").includes("timeout")) {
          throw new Error("La eliminación del jurado tardó demasiado en responder. La API puede estar procesando muchos votos o estar bloqueada. Intenta de nuevo y, si sigue igual, hay que revisar el backend.")
        }
        if (e?.response?.status === 405) {
          throw new Error("La web ya intenta borrar jurados, pero la API publicada todavía no tiene habilitado ese endpoint. Hay que desplegar el backend actualizado.")
        }
        throw e
      }
    }
  )
}

function assignedCount(categoryId: number) {
  return (uiAssignments.value[categoryId] || []).length
}

async function openAssign(judgeId: number, judgeName: string) {
  assignErr.value = ""
  assignSuccess.value = ""
  assignJudgeId.value = judgeId
  assignJudgeName.value = judgeName

  try {
    const data = await st.getJudgeCategories(judgeId)
    selectedCategoryIds.value = (data.category_ids || []).map((x) => Number(x))
    assigning.value = true
  } catch (e: any) {
    assignErr.value = e?.response?.data?.message || "No se pudieron cargar las categorías asignadas."
  }
}

function isDisabledCategory(categoryId: number) {
  const selected = selectedCategoryIds.value.includes(categoryId)
  const count = assignedCount(categoryId)
  return !selected && count >= 3
}

async function saveAssign() {
  assignErr.value = ""
  assignSuccess.value = ""
  try {
    const judgeId = assignJudgeId.value!
    for (const catId of selectedCategoryIds.value) {
      const list = uiAssignments.value[catId] || []
      if (!list.includes(judgeId) && list.length >= 3) {
        throw new Error("Una categoría no puede tener más de 3 jurados.")
      }
    }

    await st.assignJudgeCategories(judgeId, selectedCategoryIds.value)

    Object.keys(uiAssignments.value).forEach((k) => {
      const cid = Number(k)
      uiAssignments.value[cid] = (uiAssignments.value[cid] || []).filter((x) => x !== judgeId)
    })
    selectedCategoryIds.value.forEach((cid) => {
      uiAssignments.value[cid] = uiAssignments.value[cid] || []
      if (!uiAssignments.value[cid].includes(judgeId)) uiAssignments.value[cid].push(judgeId)
    })

    assigning.value = false
    const qty = selectedCategoryIds.value.length
    assignSuccess.value = qty > 0
      ? `Asignación guardada correctamente para ${assignJudgeName.value}. Categorías asignadas: ${qty}.`
      : `Asignación actualizada para ${assignJudgeName.value}. El jurado quedó sin categorías asignadas.`
  } catch (e: any) {
    assignErr.value = e?.response?.data?.message || e?.message || "Error assigning"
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
  alert("No tienes permiso para resetear o eliminar jurados.")
}
</script>

<style scoped>
.custom-scrollbar::-webkit-scrollbar {
  width: 6px;
}
.custom-scrollbar::-webkit-scrollbar-track {
  background: #f8fafc;
  border-radius: 4px;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background-color: #cbd5e1;
  border-radius: 4px;
}
</style>