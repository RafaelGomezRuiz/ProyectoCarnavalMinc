<template>
  <div class="space-y-4">
    <div class="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <p class="text-xs font-semibold uppercase tracking-[0.14em] text-amber-800">Presidencia del jurado</p>
        <button
          v-if="presidentJudge"
          class="rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-medium text-amber-800"
          @click="clearPresident"
        >
          Quitar presidente
        </button>
      </div>
      <p class="mt-1 text-sm text-amber-900">
        <span v-if="presidentJudge">
          Presidente actual: <b>{{ presidentJudge.name }}</b> ({{ presidentJudge.email }})
        </span>
        <span v-else>Aún no se ha seleccionado presidente.</span>
      </p>
    </div>

    <div class="flex items-center justify-between gap-2">
      <h2 class="text-lg font-semibold">Jurados</h2>
      <div class="flex flex-wrap gap-2">
        <button class="px-3 py-2 rounded border" @click="creating=true">Crear jurado</button>
        <button class="px-3 py-2 rounded border border-red-300 text-red-700 disabled:opacity-50" :disabled="!canManageSensitive" @click="resetAllVotes">
          Resetear todos los votos
        </button>
        <button class="px-3 py-2 rounded bg-gray-900 text-white" @click="loadAll">Refrescar</button>
      </div>
    </div>
    <div v-if="!canManageSensitive" class="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
      Solo `admin`, `kaking.choi@cultura.gob.do` y `soporte@cultura.gob.do` pueden resetear o eliminar jurados.
    </div>

    <div v-if="st.loading" class="text-gray-600">Cargando...</div>
    <div v-if="assignSuccess" class="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
      {{ assignSuccess }}
    </div>
    <div v-if="st.error" class="text-red-600 text-sm">{{ st.error }}</div>

    <div class="bg-white border rounded-xl overflow-hidden">
      <table class="w-full text-sm">
        <thead class="bg-gray-100 text-left">
          <tr>
            <th class="p-3">Jurado</th>
            <th class="p-3">Email</th>
            <th class="p-3">Rol</th>
            <th class="p-3">Acciones</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="j in st.judges" :key="j.id" class="border-t">
            <td class="p-3 font-medium">
              {{ j.name }}
              <span v-if="j.is_president" class="ml-2 inline-flex rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">
                Presidente
              </span>
            </td>
            <td class="p-3">{{ j.email }}</td>
            <td class="p-3">
              <button
                class="px-3 py-2 rounded border"
                :class="j.is_president ? 'border-amber-300 bg-amber-50 text-amber-800' : ''"
                @click="selectPresident(j)"
              >
                {{ j.is_president ? "Presidente actual" : "Definir presidente" }}
              </button>
            </td>
            <td class="p-3">
              <div class="flex flex-wrap gap-2">
                <button class="px-3 py-2 rounded border" @click="openEdit(j)">Editar</button>
                <button class="px-3 py-2 rounded border" @click="openAssign(j.id, j.name)">Asignar categorías</button>
                <button class="px-3 py-2 rounded border border-red-300 text-red-700 disabled:opacity-50" :disabled="!canManageSensitive" @click="resetVotes(j)">
                  Resetear votos
                </button>
                <button class="px-3 py-2 rounded border border-red-500 bg-red-50 text-red-700 disabled:opacity-50" :disabled="!canManageSensitive" @click="removeJudge(j)">
                  Eliminar
                </button>
              </div>
            </td>
          </tr>

          <tr v-if="!st.loading && st.judges.length === 0">
            <td class="p-3 text-gray-600" colspan="4">Sin jurados.</td>
          </tr>
        </tbody>
      </table>
    </div>
    <p v-if="presidentActionErr" class="text-sm text-red-600">{{ presidentActionErr }}</p>

    <!-- Modal crear -->
    <div v-if="creating" class="fixed inset-0 bg-black/40 flex items-center justify-center p-4">
      <div class="bg-white rounded-2xl border w-full max-w-2xl p-5">
        <div class="flex items-center justify-between">
          <h3 class="font-semibold">Crear jurado</h3>
          <button class="px-3 py-2 rounded border" @click="creating=false">Cerrar</button>
        </div>

        <div class="mt-4 grid grid-cols-1 md:grid-cols-3 gap-3">
          <input v-model="form.name" class="border rounded-lg px-3 py-2" placeholder="Nombre" />
          <input v-model="form.email" class="border rounded-lg px-3 py-2" placeholder="Email" />
          <input v-model="form.password" class="border rounded-lg px-3 py-2" placeholder="Password" type="password" />
        </div>

        <div class="mt-4 flex justify-end gap-2">
          <button class="px-3 py-2 rounded border" @click="creating=false">Cancelar</button>
          <button class="px-3 py-2 rounded bg-gray-900 text-white" @click="createJudge">Guardar</button>
        </div>

        <p v-if="err" class="text-sm text-red-600 mt-2">{{ err }}</p>
      </div>
    </div>

    <!-- Modal edición -->
    <div v-if="editing" class="fixed inset-0 bg-black/40 flex items-center justify-center p-4">
      <div class="bg-white rounded-2xl border w-full max-w-xl p-5">
        <div class="flex items-center justify-between">
          <h3 class="font-semibold">Editar jurado</h3>
          <button class="px-3 py-2 rounded border" @click="editing=false">Cerrar</button>
        </div>

        <div class="mt-4 grid grid-cols-1 gap-3">
          <input v-model="editForm.name" class="border rounded-lg px-3 py-2" placeholder="Nombre" />
          <input v-model="editForm.email" class="border rounded-lg px-3 py-2" placeholder="Email" type="email" />
          <input
            v-model="editForm.password"
            class="border rounded-lg px-3 py-2"
            placeholder="Nueva contraseña (opcional)"
            type="password"
          />
          <p class="text-xs text-gray-500">Solo completa este campo si deseas cambiar la contraseña del jurado.</p>
        </div>

        <div class="mt-4 flex justify-end gap-2">
          <button class="px-3 py-2 rounded border" @click="editing=false">Cancelar</button>
          <button class="px-3 py-2 rounded bg-gray-900 text-white" @click="saveEdit">Guardar cambios</button>
        </div>

        <p v-if="editErr" class="text-sm text-red-600 mt-2">{{ editErr }}</p>
      </div>
    </div>

    <!-- Modal asignación -->
    <div v-if="assigning" class="fixed inset-0 bg-black/40 flex items-center justify-center p-4">
      <div class="bg-white rounded-2xl border w-full max-w-2xl p-5">
        <div class="flex items-center justify-between">
          <h3 class="font-semibold">Asignar categorías: {{ assignJudgeName }}</h3>
          <button class="px-3 py-2 rounded border" @click="assigning=false">Cerrar</button>
        </div>

        <p class="text-sm text-gray-600 mt-2">
          Regla: <b>máximo 3 jurados por categoría</b> (validado en UI).
        </p>

        <div class="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
          <label
            v-for="c in st.categories"
            :key="c.id"
            class="flex items-center justify-between border rounded-xl px-3 py-2"
          >
            <div>
              <div class="font-medium">{{ c.name }}</div>
              <div class="text-xs text-gray-600">
                Asignados (UI): {{ assignedCount(c.id) }}/3
                <span v-if="c.is_closed" class="ml-2 text-green-700">(cerrada)</span>
              </div>
            </div>

            <input
              type="checkbox"
              :value="c.id"
              v-model="selectedCategoryIds"
              :disabled="isDisabledCategory(c.id)"
            />
          </label>
        </div>

        <div class="mt-4 flex justify-end gap-2">
          <button class="px-3 py-2 rounded border" @click="assigning=false">Cancelar</button>
          <button class="px-3 py-2 rounded bg-gray-900 text-white" @click="saveAssign">
            Guardar asignación
          </button>
        </div>

        <p v-if="assignErr" class="text-sm text-red-600 mt-2">{{ assignErr }}</p>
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

// Estado UI local para conteos: categoryId -> judgeIds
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
  return !selected && count >= 3 // si no está marcado, y ya hay 3, lo bloquea
}

async function saveAssign() {
  assignErr.value = ""
  assignSuccess.value = ""
  try {
    const judgeId = assignJudgeId.value!
    // Validación UI: no permitir que una categoría supere 3
    for (const catId of selectedCategoryIds.value) {
      const list = uiAssignments.value[catId] || []
      if (!list.includes(judgeId) && list.length >= 3) {
        throw new Error("Una categoría no puede tener más de 3 jurados.")
      }
    }

    await st.assignJudgeCategories(judgeId, selectedCategoryIds.value)

    // Actualiza UI local (agregar judgeId en cada categoría seleccionada)
    // y quitarlo de categorías donde estaba (en UI)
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
    assignErr.value = e?.response?.data?.message || e?.message || "Error asignando"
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
