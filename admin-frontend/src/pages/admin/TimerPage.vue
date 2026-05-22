<template>
  <div class="space-y-6 w-full">
    
    <div class="border-b border-slate-100 pb-4">
      <p class="text-[10px] font-bold uppercase tracking-widest text-[#6F42C1]">Control de tiempo</p>
      <h2 class="text-xl font-bold text-slate-800 tracking-tight mt-0.5">Cronómetro de comparsas</h2>
      <p class="text-sm text-slate-500 mt-1">Conteo oficial de 10 minutos por comparsa con avance de turno automático.</p>
    </div>

    <div class="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
      
      <div class="rounded-xl border border-slate-200 bg-slate-50/50 p-5 lg:col-span-4 flex flex-col justify-between shadow-sm">
        <div>
          <span class="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Filtro de salida</span>
          <select
            v-model.number="selectedCategoryId"
            class="mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 outline-none transition focus:border-[#6F42C1] focus:ring-2 focus:ring-[#6F42C1]/20"
          >
            <option :value="0">Todas las categorías</option>
            <option v-for="c in categories.items" :key="c.id" :value="c.id">
              {{ c.name }}
            </option>
          </select>
        </div>
        <p class="text-xs font-semibold text-slate-500 mt-4 border-t border-slate-200/60 pt-3">
          Turnos cargados en cola: <span class="text-slate-900 font-bold">{{ queue.length }}</span>
        </p>
      </div>

      <div class="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-8 shadow-sm space-y-5">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span class="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Comparsa en escenario</span>
            <h4 class="text-lg font-bold text-slate-900 mt-1 leading-tight">
              {{ currentTroupe ? `#${currentTroupe.parade_number} · ${currentTroupe.name}` : "Sin comparsas en cola" }}
            </h4>
            <p class="text-xs font-semibold text-[#007BFF] mt-1">
              {{ currentTroupe?.category?.name || "Categoría no asignada" }}
            </p>
          </div>
          
          <div class="rounded-xl border border-slate-900 bg-slate-900 px-5 py-2.5 text-center text-white min-w-[150px] shadow-sm self-start sm:self-auto">
            <p class="text-[9px] font-bold uppercase tracking-widest text-slate-400">Tiempo restante</p>
            <p class="font-mono text-3xl font-black tracking-tight mt-0.5">{{ formattedTime }}</p>
          </div>
        </div>

        <div class="space-y-1.5">
          <div class="h-2.5 overflow-hidden rounded-full bg-slate-100 border border-slate-200/40">
            <div
              class="h-full rounded-full bg-gradient-to-r from-[#6F42C1] to-[#007BFF] transition-all duration-300"
              :style="{ width: `${progress}%` }"
            ></div>
          </div>
          <div class="flex items-center justify-between text-[11px] font-bold text-slate-400 uppercase tracking-wider">
            <span>Progreso del acto</span>
            <span class="text-slate-600 font-mono">{{ Math.round(progress) }}% consumido</span>
          </div>
        </div>

        <div class="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
          <button class="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-40" :disabled="running || !currentTroupe" @click="startTimer">
            Iniciar
          </button>
          <button class="rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-amber-600 disabled:opacity-40" :disabled="!running" @click="stopTimer">
            Parar
          </button>
          <button class="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition disabled:opacity-40" :disabled="!currentTroupe" @click="resetCurrentTimer">
            Reiniciar
          </button>
          <button class="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition disabled:opacity-40" :disabled="!canGoPrev" @click="prevTroupe">
            Anterior
          </button>
          <button class="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition disabled:opacity-40" :disabled="!canGoNext" @click="nextTroupe">
            Siguiente
          </button>
          <button class="rounded-lg bg-red-50 border border-red-200 px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-100 transition sm:ml-auto" @click="resetSession">
            Reiniciar jornada
          </button>
        </div>
      </div>

    </div>

    <section class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
      <div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between border-b border-slate-100 pb-3">
        <div>
          <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Seguridad de la pasarela</p>
          <h3 class="text-base font-bold text-slate-800 mt-0.5">Control de acceso móvil (APK)</h3>
          <p class="text-sm text-slate-500 mt-0.5">Bloquea o habilita el ingreso de la app móvil para todos los usuarios del jurado de forma global.</p>
        </div>
        <span
          class="inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider self-start sm:self-auto"
          :class="mobileAccessState.is_locked ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'"
        >
          {{ mobileAccessState.is_locked ? "APK Bloqueada" : "APK Habilitada" }}
        </span>
      </div>

      <div class="grid grid-cols-1 gap-4 lg:grid-cols-12 items-end">
        <div class="lg:col-span-9 space-y-1.5">
          <label class="block text-xs font-bold uppercase tracking-wider text-slate-400">Mensaje de bloqueo en pantalla del móvil</label>
          <input
            v-model="mobileLockReason"
            class="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm outline-none transition focus:border-red-500 focus:bg-white"
            placeholder="Ej: Evaluación pausada por mantenimiento institucional técnico."
          />
          <p class="text-[11px] font-semibold text-slate-400">
            Vigencia del bloqueo: 
            <span class="text-slate-700 font-bold">{{ mobileAccessState.lock_until ? formatLockUntil(mobileAccessState.lock_until) : "Hasta habilitación manual por administración" }}</span>
          </p>
        </div>
        <div class="lg:col-span-3 flex justify-end w-full">
          <button
            class="w-full sm:w-auto rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition disabled:opacity-50"
            :disabled="mobileAccessLoading || mobileAccessSaving"
            @click="loadMobileAccess"
          >
            Refrescar candado
          </button>
        </div>
      </div>

      <div class="flex flex-wrap gap-2 pt-3 border-t border-slate-100">
        <button class="rounded-lg border border-red-200 bg-red-50/50 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 transition disabled:opacity-40" :disabled="mobileAccessSaving" @click="lockMobile(24)">
          Bloquear 24h
        </button>
        <button class="rounded-lg border border-red-200 bg-red-50/50 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 transition disabled:opacity-40" :disabled="mobileAccessSaving" @click="lockMobile(72)">
          Bloquear 3 días
        </button>
        <button class="rounded-lg border border-red-200 bg-red-50/50 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 transition disabled:opacity-40" :disabled="mobileAccessSaving" @click="lockMobile(168)">
          Bloquear 7 días
        </button>
        <button class="rounded-lg border border-red-200 bg-red-50/50 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 transition disabled:opacity-40" :disabled="mobileAccessSaving" @click="lockMobile(720)">
          Bloquear 1 mes
        </button>
        <button class="rounded-lg border border-red-200 bg-red-50/50 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 transition disabled:opacity-40" :disabled="mobileAccessSaving" @click="lockMobile(null)">
          Bloquear indefinido
        </button>
        <button class="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700 transition disabled:opacity-40 sm:ml-auto" :disabled="mobileAccessSaving" @click="unlockMobile">
          Habilitar acceso APK
        </button>
      </div>
    </section>

    <section class="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
      <div class="border-b border-slate-100 px-5 py-4 bg-slate-50/20">
        <h3 class="font-bold text-slate-800 text-sm">Orden de paso secuencial</h3>
        <p class="text-xs text-slate-500">Listado cronológico de comparsas. Cada registro dispone de un bloque de 10 minutos en escena.</p>
      </div>

      <div v-if="loading" class="px-5 py-6 text-sm font-medium text-slate-400 italic">Cargando grilla secuencial de comparsas...</div>
      <div v-else-if="!queue.length" class="px-5 py-6 text-sm font-medium text-slate-400 text-center italic">No hay comparsas registradas para la categoría filtrada.</div>

      <div v-else class="overflow-x-auto">
        <table class="w-full text-left text-sm text-slate-600">
          <thead class="bg-slate-50 text-slate-900 border-b border-slate-200">
            <tr>
              <th class="px-5 py-3 font-bold tracking-wide">Estado</th>
              <th class="px-5 py-3 font-bold tracking-wide">#</th>
              <th class="px-5 py-3 font-bold tracking-wide">Comparsa</th>
              <th class="px-5 py-3 font-bold tracking-wide">Categoría</th>
              <th class="px-5 py-3 font-bold tracking-wide">Hora de cierre</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <tr
              v-for="(t, idx) in queue"
              :key="t.id"
              class="transition-colors"
              :class="idx === currentIndex ? 'bg-blue-50/40 font-semibold ring-1 ring-inset ring-blue-100/70' : 'hover:bg-slate-50/30'"
            >
              <td class="px-5 py-3.5 whitespace-nowrap">
                <span class="inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider" :class="statusClass(idx)">
                  {{ statusLabel(idx) }}
                </span>
              </td>
              <td class="px-5 py-3.5 font-mono text-xs text-slate-400">{{ t.parade_number }}</td>
              <td class="px-5 py-3.5 font-semibold text-slate-900">{{ t.name }}</td>
              <td class="px-5 py-3.5 text-slate-500 font-medium text-xs">{{ t.category?.name || "-" }}</td>
              <td class="px-5 py-3.5 font-mono text-xs text-slate-500">{{ finishedTimes[t.id] || "-" }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue"
import http from "@/api/http"
import { useCategoriesStore } from "@/stores/categories"
import { useTroupesStore, type Troupe } from "@/stores/troupes"

const categories = useCategoriesStore()
const troupes = useTroupesStore()

const SLOT_MS = 10 * 60 * 1000
const selectedCategoryId = ref(0)
const currentIndex = ref(0)
const running = ref(false)
const consumedMs = ref(0)
const remainingMs = ref(SLOT_MS)
const startedAtMs = ref<number | null>(null)
const finishedTimes = ref<Record<number, string>>({})
let ticker: ReturnType<typeof setInterval> | null = null
const mobileAccessLoading = ref(false)
const mobileAccessSaving = ref(false)
const mobileLockReason = ref("")
const mobileAccess = ref<{
  is_locked: boolean
  lock_until: string | null
  reason: string | null
} | null>(null)
const mobileAccessState = computed(() => mobileAccess.value || { is_locked: false, lock_until: null, reason: null })

onMounted(async () => {
  await Promise.all([categories.fetchAll(), troupes.fetchAll()])
  await loadMobileAccess()
})

onBeforeUnmount(() => {
  clearTicker()
})

const loading = computed(() => categories.loading || troupes.loading)

const queue = computed<Troupe[]>(() => {
  const list = selectedCategoryId.value
    ? troupes.items.filter((t) => t.category_id === selectedCategoryId.value)
    : troupes.items.slice()

  return list
    .slice()
    .sort((a, b) => {
      const byCategory = String(a.category?.name || "").localeCompare(String(b.category?.name || ""))
      if (!selectedCategoryId.value && byCategory !== 0) return byCategory
      return Number(a.parade_number || 0) - Number(b.parade_number || 0)
    })
})

const currentTroupe = computed(() => queue.value[currentIndex.value] || null)

const progress = computed(() => {
  const used = SLOT_MS - remainingMs.value
  return Math.max(0, Math.min(100, (used / SLOT_MS) * 100))
})

const formattedTime = computed(() => formatMs(remainingMs.value))
const canGoPrev = computed(() => currentIndex.value > 0)
const canGoNext = computed(() => currentIndex.value < queue.value.length - 1)

watch([selectedCategoryId, queue], () => {
  resetSession(false)
})

watch(running, (isRunning) => {
  if (isRunning) {
    startTicker()
  } else {
    clearTicker()
  }
})

function startTimer() {
  if (!currentTroupe.value || running.value) return
  startedAtMs.value = Date.now() - consumedMs.value
  running.value = true
}

function stopTimer() {
  if (!running.value) return
  syncElapsed()
  running.value = false
}

function resetCurrentTimer() {
  running.value = false
  consumedMs.value = 0
  remainingMs.value = SLOT_MS
  startedAtMs.value = null
}

function nextTroupe() {
  if (!canGoNext.value) return
  running.value = false
  currentIndex.value += 1
  consumedMs.value = 0
  remainingMs.value = SLOT_MS
  startedAtMs.value = null
}

function prevTroupe() {
  if (!canGoPrev.value) return
  running.value = false
  currentIndex.value -= 1
  consumedMs.value = 0
  remainingMs.value = SLOT_MS
  startedAtMs.value = null
}

function resetSession(confirmReset = true) {
  if (confirmReset && !confirm("¿Reiniciar el cronómetro y el estado de toda la jornada?")) return
  running.value = false
  currentIndex.value = 0
  consumedMs.value = 0
  remainingMs.value = SLOT_MS
  startedAtMs.value = null
  finishedTimes.value = {}
}

function tick() {
  syncElapsed()
  if (remainingMs.value <= 0) {
    completeCurrentTurn()
  }
}

function syncElapsed() {
  if (!startedAtMs.value) return
  const elapsed = Math.max(0, Date.now() - startedAtMs.value)
  consumedMs.value = Math.min(SLOT_MS, elapsed)
  remainingMs.value = Math.max(0, SLOT_MS - consumedMs.value)
}

function completeCurrentTurn() {
  const troupe = currentTroupe.value
  if (!troupe) {
    running.value = false
    return
  }

  finishedTimes.value = {
    ...finishedTimes.value,
    [troupe.id]: new Date().toLocaleTimeString(),
  }

  if (canGoNext.value) {
    currentIndex.value += 1
    consumedMs.value = 0
    remainingMs.value = SLOT_MS
    startedAtMs.value = Date.now()
    return
  }

  running.value = false
  consumedMs.value = SLOT_MS
  remainingMs.value = 0
  startedAtMs.value = null
}

function startTicker() {
  clearTicker()
  ticker = setInterval(tick, 250)
}

function clearTicker() {
  if (!ticker) return
  clearInterval(ticker)
  ticker = null
}

function formatMs(ms: number) {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000))
  const mins = Math.floor(totalSeconds / 60)
  const secs = totalSeconds % 60
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`
}

function statusLabel(idx: number) {
  const troupe = queue.value[idx]
  if (!troupe) return "Sin estado"
  if (finishedTimes.value[troupe.id]) return "Completada"
  if (idx === currentIndex.value) return running.value ? "En escenario" : "Lista"
  if (idx < currentIndex.value) return "Completada"
  return "En espera"
}

function statusClass(idx: number) {
  const label = statusLabel(idx)
  if (label === "Completada") return "bg-emerald-50 border border-emerald-200 text-emerald-700"
  if (label === "En escenario") return "bg-blue-50 border border-blue-200 text-[#007BFF]"
  if (label === "Lista") return "bg-amber-50 border border-amber-200 text-amber-700"
  return "bg-slate-50 border border-slate-200 text-slate-500"
}

async function loadMobileAccess() {
  mobileAccessLoading.value = true
  try {
    const { data } = await http.get("/admin/mobile-access/status")
    mobileAccess.value = {
      is_locked: !!data?.is_locked,
      lock_until: data?.lock_until || null,
      reason: data?.reason || null,
    }
    if (!mobileLockReason.value && data?.reason) {
      mobileLockReason.value = String(data.reason)
    }
  } catch (e: any) {
    alert(e?.response?.data?.message || "No se pudo consultar el estado del candado APK.")
  } finally {
    mobileAccessLoading.value = false
  }
}

async function lockMobile(hours: number | null) {
  if (!confirm("¿Confirmas bloquear el acceso de la app móvil?")) return
  mobileAccessSaving.value = true
  try {
    const { data } = await http.post("/admin/mobile-access/lock", {
      duration_hours: hours,
      reason: mobileLockReason.value?.trim() || null,
    })
    mobileAccess.value = {
      is_locked: true,
      lock_until: data?.lock_until || null,
      reason: data?.reason || null,
    }
    alert(data?.message || "APK bloqueada.")
  } catch (e: any) {
    alert(e?.response?.data?.message || "No se pudo bloquear la APK.")
  } finally {
    mobileAccessSaving.value = false
  }
}

async function unlockMobile() {
  if (!confirm("¿Confirmas habilitar nuevamente el acceso de la app móvil?")) return
  mobileAccessSaving.value = true
  try {
    const { data } = await http.post("/admin/mobile-access/unlock")
    mobileAccess.value = {
      is_locked: false,
      lock_until: null,
      reason: null,
    }
    alert(data?.message || "APK habilitada.")
  } catch (e: any) {
    alert(e?.response?.data?.message || "No se pudo habilitar la APK.")
  } finally {
    mobileAccessSaving.value = false
  }
}

function formatLockUntil(iso: string) {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return "fecha inválida"
  return d.toLocaleString()
}
</script>

<style scoped>
.custom-scrollbar::-webkit-scrollbar {
  width: 4px;
}
.custom-scrollbar::-webkit-scrollbar-track {
  background: transparent;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background-color: #cbd5e1;
  border-radius: 10px;
}
</style>