<template>
  <div class="space-y-6 w-full">
    
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-100 pb-5">
      <div>
        <p class="text-[10px] font-bold uppercase tracking-widest text-[#6F42C1]">Presidencia del jurado</p>
        <h2 class="text-xl font-bold text-slate-800 tracking-tight mt-0.5">Desempates institucionales</h2>
        <p class="text-sm text-slate-500 mt-1">Los votos del presidente no se suman al ranking general; se usan exclusivamente para decidir empates.</p>
      </div>
      <button 
        class="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 focus:ring-2 focus:ring-slate-200 flex-shrink-0" 
        @click="load"
      >
        Refrescar empates
      </button>
    </div>

    <div v-if="loading" class="flex items-center gap-2 text-sm font-medium text-slate-500">
      <span class="animate-pulse h-2 w-2 rounded-full bg-[#007BFF]"></span> Cargando empates del sistema...
    </div>
    
    <div v-else-if="error" class="rounded-lg border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-600">
      {{ error }}
    </div>
    
    <div v-else-if="!enabled" class="rounded-xl border border-amber-200 bg-amber-50/40 p-5 text-sm font-medium text-amber-800 leading-relaxed">
      {{ blockedMessage || "Debes cerrar todas las categorías del sistema para habilitar la resolución de desempates." }}
    </div>
    
    <div v-else-if="!hasTies" class="rounded-xl border border-dashed border-slate-200 bg-slate-50/50 p-8 text-center text-sm font-medium text-slate-400">
      No hay empates pendientes por resolver en ninguna categoría.
    </div>

    <template v-else>
      
      <section v-for="cat in categoryTies" :key="cat.category_id" class="space-y-4">
        <div class="border-l-4 border-[#6F42C1] pl-3">
          <h3 class="text-base font-bold text-slate-800">{{ cat.category_name }}</h3>
          <p class="text-xs text-slate-500 mt-0.5">Empates registrados dentro de esta rama competitiva.</p>
        </div>

        <div class="grid gap-4">
          <div v-for="tie in cat.ties" :key="tieKey(tie)" class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
            <p class="text-[11px] font-bold uppercase tracking-wider text-slate-400">Empate en el ranking con {{ tie.score }} puntos</p>
            
            <div class="grid gap-3 md:grid-cols-2">
              <button
                v-for="troupe in tie.troupes"
                :key="troupe.troupe_id"
                class="rounded-xl border p-4 text-left transition-all duration-200 flex flex-col justify-between"
                :class="tie.winner_troupe_id === troupe.troupe_id 
                  ? 'border-[#007BFF] bg-blue-50/40 ring-1 ring-[#007BFF] shadow-sm' 
                  : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/40'"
                :disabled="savingKey === tieKey(tie)"
                type="button"
                @click="resolveTie(tie, troupe.troupe_id)"
              >
                <div>
                  <p class="font-bold text-slate-900 text-sm">#{{ troupe.parade_number }} - {{ troupe.troupe_name }}</p>
                  <p class="text-xs text-slate-400 font-medium mt-1">Suma acumulada del jurado: {{ tie.score }} pts</p>
                </div>
                <p class="mt-3 text-xs font-semibold text-slate-600 bg-slate-100 border border-slate-200/60 px-2.5 py-1 rounded self-start">
                  Voto de desempate presidente: <span class="font-bold text-slate-900">{{ troupe.president_total }}</span>
                </p>
              </button>
            </div>
          </div>
        </div>
      </section>

      <section v-if="globalTies.length" class="space-y-4 pt-4 border-t border-slate-100">
        <div class="border-l-4 border-[#007BFF] pl-3">
          <h3 class="text-base font-bold text-slate-800">Gran Ganador / Lista de Ganadores Globales</h3>
          <p class="text-xs text-slate-500 mt-0.5">Empates en la sumatoria máxima entre distintas categorías.</p>
        </div>

        <div class="grid gap-4">
          <div v-for="tie in globalTies" :key="tieKey(tie)" class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
            <p class="text-[11px] font-bold uppercase tracking-wider text-slate-400">Empate global absoluto con {{ tie.score }} puntos</p>
            
            <div class="grid gap-3 md:grid-cols-2">
              <button
                v-for="troupe in tie.troupes"
                :key="troupe.troupe_id"
                class="rounded-xl border p-4 text-left transition-all duration-200 flex flex-col justify-between"
                :class="tie.winner_troupe_id === troupe.troupe_id 
                  ? 'border-[#007BFF] bg-blue-50/40 ring-1 ring-[#007BFF] shadow-sm' 
                  : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/40'"
                :disabled="savingKey === tieKey(tie)"
                type="button"
                @click="resolveTie(tie, troupe.troupe_id)"
              >
                <div>
                  <p class="font-bold text-slate-900 text-sm">#{{ troupe.parade_number }} - {{ troupe.troupe_name }}</p>
                  <p class="text-xs font-semibold text-[#007BFF] mt-0.5">Categoría: {{ troupe.category_name || "-" }}</p>
                </div>
                <p class="mt-3 text-xs font-semibold text-slate-600 bg-slate-100 border border-slate-200/60 px-2.5 py-1 rounded self-start">
                  Voto de desempate presidente: <span class="font-bold text-slate-900">{{ troupe.president_total }}</span>
                </p>
              </button>
            </div>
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