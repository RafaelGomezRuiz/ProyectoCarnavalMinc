<template>
  <div class="space-y-5">
    <section class="panel-surface overflow-hidden">
      <div class="bg-gradient-to-r from-emerald-700 via-teal-700 to-cyan-700 px-5 py-5 text-white">
        <p class="text-xs uppercase tracking-[0.16em] text-white/80">Control de tiempo</p>
        <h2 class="mt-1 text-xl font-semibold">Cronómetro de comparsas</h2>
        <p class="mt-1 text-sm text-white/90">
          Conteo oficial de 10 minutos por comparsa con avance de turno.
        </p>
      </div>

      <div class="p-5">
        <div class="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div class="panel-surface border-emerald-100 bg-emerald-50/50 p-4 lg:col-span-4">
            <p class="text-xs uppercase tracking-[0.14em] text-emerald-700">Filtro de salida</p>
            <select
              v-model.number="selectedCategoryId"
              class="mt-2 w-full rounded-xl border border-emerald-200 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-100"
            >
              <option :value="0">Todas las categorías</option>
              <option v-for="c in categories.items" :key="c.id" :value="c.id">
                {{ c.name }}
              </option>
            </select>
            <p class="mt-3 text-xs text-emerald-800/80">
              Turnos cargados: <b>{{ queue.length }}</b>
            </p>
          </div>

          <div class="panel-surface border-cyan-100 bg-cyan-50/60 p-4 lg:col-span-8">
            <div class="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p class="text-xs uppercase tracking-[0.14em] text-cyan-800">Comparsa en turno</p>
                <p class="text-lg font-semibold text-slate-900">
                  {{ currentTroupe ? `${currentTroupe.parade_number} · ${currentTroupe.name}` : "Sin comparsas" }}
                </p>
                <p class="text-sm text-slate-600">
                  {{ currentTroupe?.category?.name || "Sin categoría" }}
                </p>
              </div>
              <div class="rounded-xl bg-slate-900 px-4 py-2 text-center text-white">
                <p class="text-xs uppercase tracking-[0.14em] text-white/70">Tiempo restante</p>
                <p class="font-mono text-3xl font-bold">{{ formattedTime }}</p>
              </div>
            </div>

            <div class="mt-4">
              <div class="h-3 overflow-hidden rounded-full bg-slate-200">
                <div
                  class="h-full rounded-full bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 transition-all"
                  :style="{ width: `${progress}%` }"
                ></div>
              </div>
              <p class="mt-1 text-xs text-slate-600">Tiempo consumido: {{ Math.round(progress) }}%</p>
            </div>

            <div class="mt-4 flex flex-wrap gap-2">
              <button
                class="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-medium text-white shadow-sm disabled:opacity-50"
                :disabled="running || !currentTroupe"
                @click="startTimer"
              >
                Iniciar
              </button>
              <button
                class="rounded-xl bg-amber-500 px-4 py-2 text-sm font-medium text-white shadow-sm disabled:opacity-50"
                :disabled="!running"
                @click="stopTimer"
              >
                Parar
              </button>
              <button
                class="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 disabled:opacity-50"
                :disabled="!currentTroupe"
                @click="resetCurrentTimer"
              >
                Reiniciar
              </button>
              <button
                class="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 disabled:opacity-50"
                :disabled="!canGoPrev"
                @click="prevTroupe"
              >
                Anterior
              </button>
              <button
                class="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 disabled:opacity-50"
                :disabled="!canGoNext"
                @click="nextTroupe"
              >
                Siguiente
              </button>
              <button
                class="rounded-xl border border-red-300 bg-red-50 px-4 py-2 text-sm font-medium text-red-700"
                @click="resetSession"
              >
                Reiniciar jornada
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="panel-surface p-5">
      <div class="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p class="text-xs uppercase tracking-[0.16em] text-slate-500">Candado de APK</p>
          <h3 class="text-lg font-semibold text-slate-900">Control de acceso móvil</h3>
          <p class="text-sm text-slate-600">
            Bloquea o habilita el ingreso de la app móvil para todos los usuarios.
          </p>
        </div>
        <div
          class="inline-flex rounded-full px-3 py-1 text-xs font-semibold"
          :class="mobileAccessState.is_locked ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'"
        >
          {{ mobileAccessState.is_locked ? "APK bloqueada" : "APK habilitada" }}
        </div>
      </div>

      <div class="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div class="lg:col-span-8">
          <label class="block text-sm font-medium text-slate-700">Mensaje de bloqueo (opcional)</label>
          <input
            v-model="mobileLockReason"
            class="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-red-500 focus:ring-4 focus:ring-red-100"
            placeholder="Ej: Sistema en mantenimiento institucional."
          />
            <p class="mt-2 text-xs text-slate-500">
            Vigencia actual:
            <b>{{ mobileAccessState.lock_until ? formatLockUntil(mobileAccessState.lock_until) : "hasta habilitar manualmente" }}</b>
          </p>
        </div>
        <div class="lg:col-span-4 flex items-end justify-end">
          <button
            class="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 disabled:opacity-50"
            :disabled="mobileAccessLoading || mobileAccessSaving"
            @click="loadMobileAccess"
          >
            Refrescar estado
          </button>
        </div>
      </div>

      <div class="mt-4 flex flex-wrap gap-2">
        <button
          class="rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-sm font-medium text-red-700 disabled:opacity-50"
          :disabled="mobileAccessSaving"
          @click="lockMobile(24)"
        >
          Bloquear 24h
        </button>
        <button
          class="rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-sm font-medium text-red-700 disabled:opacity-50"
          :disabled="mobileAccessSaving"
          @click="lockMobile(72)"
        >
          Bloquear 3 días
        </button>
        <button
          class="rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-sm font-medium text-red-700 disabled:opacity-50"
          :disabled="mobileAccessSaving"
          @click="lockMobile(168)"
        >
          Bloquear 7 días
        </button>
        <button
          class="rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-sm font-medium text-red-700 disabled:opacity-50"
          :disabled="mobileAccessSaving"
          @click="lockMobile(720)"
        >
          Bloquear 1 mes
        </button>
        <button
          class="rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-sm font-medium text-red-700 disabled:opacity-50"
          :disabled="mobileAccessSaving"
          @click="lockMobile(null)"
        >
          Bloquear manual
        </button>
        <button
          class="rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-700 disabled:opacity-50"
          :disabled="mobileAccessSaving"
          @click="unlockMobile"
        >
          Habilitar APK
        </button>
      </div>
    </section>

    <section class="table-shell">
      <div class="border-b border-slate-200 px-5 py-4">
        <h3 class="font-semibold text-slate-900">Orden de paso</h3>
        <p class="text-sm text-slate-600">Cada comparsa tiene un bloque de 10 minutos.</p>
      </div>

      <div v-if="loading" class="px-5 py-4 text-sm text-slate-600">Cargando comparsas...</div>
      <div v-else-if="!queue.length" class="px-5 py-4 text-sm text-slate-600">
        No hay comparsas para la categoría seleccionada.
      </div>

      <div v-else class="overflow-auto">
        <table class="w-full text-sm">
          <thead class="bg-slate-100/90 text-left text-slate-700">
            <tr>
              <th class="p-3">Estado</th>
              <th class="p-3">#</th>
              <th class="p-3">Comparsa</th>
              <th class="p-3">Categoría</th>
              <th class="p-3">Hora de cierre</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="(t, idx) in queue"
              :key="t.id"
              class="border-t border-slate-100"
              :class="idx === currentIndex ? 'bg-cyan-50/60' : ''"
            >
              <td class="p-3">
                <span
                  class="inline-flex rounded-full px-2.5 py-1 text-xs font-semibold"
                  :class="statusClass(idx)"
                >
                  {{ statusLabel(idx) }}
                </span>
              </td>
              <td class="p-3 text-slate-700">{{ t.parade_number }}</td>
              <td class="p-3 font-medium text-slate-900">{{ t.name }}</td>
              <td class="p-3 text-slate-700">{{ t.category?.name || "-" }}</td>
              <td class="p-3 text-slate-700">{{ finishedTimes[t.id] || "-" }}</td>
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
  if (label === "Completada") return "bg-emerald-100 text-emerald-800"
  if (label === "En escenario") return "bg-cyan-100 text-cyan-800"
  if (label === "Lista") return "bg-amber-100 text-amber-800"
  return "bg-slate-100 text-slate-700"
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
