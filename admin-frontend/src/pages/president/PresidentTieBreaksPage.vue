<template>
  <div class="space-y-5">
    <div class="panel-surface p-5">
      <p class="text-xs uppercase tracking-[0.16em] text-slate-500">Presidencia del jurado</p>
      <h2 class="mt-1 text-xl font-semibold text-slate-900">Desempates</h2>
      <p class="mt-2 text-sm text-slate-600">
        Los votos del presidente no se suman al ranking general; se usan para decidir empates.
      </p>
      <div class="mt-4">
        <button class="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700" @click="load">
          Refrescar empates
        </button>
      </div>
    </div>

    <div v-if="loading" class="panel-surface p-4 text-sm text-slate-600">Cargando empates...</div>
    <div v-else-if="error" class="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{{ error }}</div>
    <div v-else-if="!enabled" class="panel-surface p-5 text-sm text-slate-600">
      {{ blockedMessage || "Debes cerrar todas las categorías para habilitar esta sección." }}
    </div>
    <div v-else-if="!hasTies" class="panel-surface p-5 text-sm text-slate-600">No hay empates pendientes.</div>

    <template v-else>
      <section v-for="cat in categoryTies" :key="cat.category_id" class="space-y-3">
        <div>
          <p class="text-sm font-semibold text-slate-900">{{ cat.category_name }}</p>
        </div>

        <div v-for="tie in cat.ties" :key="tieKey(tie)" class="panel-surface p-5">
          <p class="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">Empate en {{ tie.score }} puntos</p>
          <div class="mt-4 grid gap-3 md:grid-cols-2">
            <button
              v-for="troupe in tie.troupes"
              :key="troupe.troupe_id"
              class="rounded-2xl border p-4 text-left transition"
              :class="tie.winner_troupe_id === troupe.troupe_id ? 'border-blue-700 bg-blue-50' : 'border-slate-200 bg-white hover:border-slate-300'"
              :disabled="savingKey === tieKey(tie)"
              type="button"
              @click="resolveTie(tie, troupe.troupe_id)"
            >
              <p class="font-semibold text-slate-900">#{{ troupe.parade_number }} - {{ troupe.troupe_name }}</p>
              <p class="mt-1 text-sm text-slate-600">Voto presidente: {{ troupe.president_total }}</p>
            </button>
          </div>
        </div>
      </section>

      <section v-if="globalTies.length" class="space-y-3">
        <div>
          <p class="text-sm font-semibold text-slate-900">Gran ganador / lista de ganadores</p>
        </div>

        <div v-for="tie in globalTies" :key="tieKey(tie)" class="panel-surface p-5">
          <p class="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">Empate global en {{ tie.score }} puntos</p>
          <div class="mt-4 grid gap-3 md:grid-cols-2">
            <button
              v-for="troupe in tie.troupes"
              :key="troupe.troupe_id"
              class="rounded-2xl border p-4 text-left transition"
              :class="tie.winner_troupe_id === troupe.troupe_id ? 'border-blue-700 bg-blue-50' : 'border-slate-200 bg-white hover:border-slate-300'"
              :disabled="savingKey === tieKey(tie)"
              type="button"
              @click="resolveTie(tie, troupe.troupe_id)"
            >
              <p class="font-semibold text-slate-900">#{{ troupe.parade_number }} - {{ troupe.troupe_name }}</p>
              <p class="mt-1 text-sm text-slate-600">
                Categoría: {{ troupe.category_name || "-" }} | Voto presidente: {{ troupe.president_total }}
              </p>
            </button>
          </div>
        </div>
      </section>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from "vue"
import http from "@/api/http"
import { useAuthStore } from "@/stores/auth"

type TieTroupe = {
  troupe_id: number
  troupe_name: string
  parade_number: number
  category_id: number | null
  category_name: string | null
  total_score: number
  president_total: number
}

type TieGroup = {
  scope: "category" | "global"
  category_id: number | null
  score: number
  winner_troupe_id: number | null
  troupes: TieTroupe[]
}

type CategoryTie = {
  category_id: number
  category_name: string
  ties: TieGroup[]
}

const loading = ref(true)
const error = ref("")
const savingKey = ref("")
const enabled = ref(false)
const blockedMessage = ref("")
const categoryTies = ref<CategoryTie[]>([])
const globalTies = ref<TieGroup[]>([])
const auth = useAuthStore()

const hasTies = computed(() => categoryTies.value.some((x) => x.ties.length > 0) || globalTies.value.length > 0)
const tieBreakBasePath = computed(() => (auth.canAccessAdmin ? "/admin/tie-breaks" : "/judge/president/tie-breaks"))

onMounted(load)

async function load() {
  loading.value = true
  error.value = ""
  try {
    const { data } = await http.get(tieBreakBasePath.value)
    enabled.value = !!data?.enabled
    blockedMessage.value = data?.message || ""
    categoryTies.value = data?.category_ties || []
    globalTies.value = data?.global_ties || []
  } catch (e: any) {
    error.value = e?.response?.data?.message || "No se pudieron cargar los empates."
  } finally {
    loading.value = false
  }
}

function tieKey(tie: TieGroup) {
  return `${tie.scope}-${tie.category_id ?? "global"}-${tie.score}`
}

async function resolveTie(tie: TieGroup, troupeId: number) {
  savingKey.value = tieKey(tie)
  error.value = ""
  try {
    await http.post(`${tieBreakBasePath.value}/resolve`, {
      scope: tie.scope,
      category_id: tie.category_id,
      score: tie.score,
      winner_troupe_id: troupeId,
    })
    await load()
  } catch (e: any) {
    error.value = e?.response?.data?.message || "No se pudo guardar el desempate."
  } finally {
    savingKey.value = ""
  }
}
</script>
