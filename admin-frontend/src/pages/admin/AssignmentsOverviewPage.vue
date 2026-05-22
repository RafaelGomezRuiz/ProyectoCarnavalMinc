<template>
  <div class="space-y-8 w-full">
    
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5">
      <div>
        <p class="text-[10px] font-bold uppercase tracking-widest text-[#6F42C1]">Consulta de asignaciones</p>
        <h2 class="text-xl font-bold text-slate-800 tracking-tight mt-0.5">Categorías y jurados asignados</h2>
        <p class="text-sm text-slate-500 mt-1">Visualiza qué jurados y qué comparsas tiene cada categoría, y qué categorías tiene cada jurado.</p>
      </div>
      <button 
        class="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 focus:ring-2 focus:ring-slate-200 flex-shrink-0" 
        @click="loadAll"
      >
        Refrescar
      </button>
    </div>

    <div v-if="loading" class="flex items-center gap-2 text-sm font-medium text-slate-500">
      <span class="animate-pulse h-2 w-2 rounded-full bg-[#007BFF]"></span> Cargando asignaciones...
    </div>
    <div v-else-if="error" class="rounded-lg border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-600">
      {{ error }}
    </div>

    <template v-else>
      <section class="space-y-4">
        <div class="border-l-4 border-[#6F42C1] pl-3">
          <h3 class="text-base font-bold text-slate-800">Por categoría</h3>
          <p class="text-xs text-slate-500 mt-0.5">Cada categoría con los jurados que tiene asignados.</p>
        </div>

        <div class="grid gap-6 md:grid-cols-2">
          <div v-for="category in categoryAssignments" :key="category.id" class="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm flex flex-col justify-between">
            <div>
              <div class="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
                <div>
                  <h4 class="font-bold text-slate-900 text-base leading-tight">{{ category.name }}</h4>
                  <p class="text-xs font-medium text-slate-400 mt-1">{{ category.province_name || "Sin provincia" }}</p>
                </div>
                <span
                  class="inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider flex-shrink-0"
                  :class="category.is_closed ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'"
                >
                  {{ category.is_closed ? "Cerrada" : "Abierta" }}
                </span>
              </div>

              <div class="mt-4">
                <p class="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Jurados</p>
                <div class="space-y-2">
                  <div v-for="judge in category.judges" :key="judge.id" class="rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2">
                    <p class="text-sm font-semibold text-slate-800">
                      {{ judge.name }}
                      <span v-if="judge.is_president" class="ml-1.5 inline-flex rounded bg-amber-100 px-1.5 py-0.5 text-[9px] font-bold uppercase text-amber-800">Presidente</span>
                    </p>
                    <p class="text-xs text-slate-500 font-mono mt-0.5">{{ judge.email }}</p>
                  </div>
                  <div v-if="!category.judges.length" class="text-xs text-slate-400 italic py-1">Sin jurados asignados.</div>
                </div>
              </div>
            </div>

            <div class="mt-5 border-t border-slate-100 pt-4">
              <p class="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Comparsas</p>
              <div class="space-y-2 max-h-[160px] overflow-y-auto pr-1 custom-scrollbar">
                <div v-for="troupe in category.troupes" :key="troupe.id" class="rounded-lg border border-slate-100 bg-slate-50/50 px-3 py-2 flex items-center justify-between gap-2">
                  <div>
                    <p class="text-sm font-medium text-slate-800"><span class="font-bold text-[#007BFF]">#{{ troupe.parade_number }}</span> - {{ troupe.name }}</p>
                    <p class="text-xs text-slate-400 mt-0.5">{{ troupe.province_name || "Sin provincia" }}</p>
                  </div>
                </div>
                <div v-if="!category.troupes.length" class="text-xs text-slate-400 italic py-1">Sin comparsas registradas.</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section class="space-y-4 pt-4 border-t border-slate-100">
        <div class="border-l-4 border-[#007BFF] pl-3">
          <h3 class="text-base font-bold text-slate-800">Por jurado</h3>
          <p class="text-xs text-slate-500 mt-0.5">Cada jurado con las categorías que tiene asignadas.</p>
        </div>

        <div class="grid gap-4 md:grid-cols-2">
          <div v-for="judge in judgeAssignments" :key="judge.id" class="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm">
            <div class="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h4 class="font-bold text-slate-900 text-base leading-tight">
                  {{ judge.name }}
                  <span v-if="judge.is_president" class="ml-2 inline-flex rounded bg-amber-100 px-1.5 py-0.5 text-[9px] font-bold uppercase text-amber-800">Presidente</span>
                </h4>
                <p class="text-xs font-medium text-slate-400 font-mono mt-1">{{ judge.email }}</p>
              </div>
            </div>

            <div class="mt-4">
              <p class="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Categorías asignadas</p>
              <div class="flex flex-wrap gap-2">
                <span
                  v-for="category in judge.categories"
                  :key="category.id"
                  class="inline-flex items-center rounded-lg bg-blue-50 border border-blue-100/50 px-3 py-1.5 text-xs font-semibold text-[#007BFF]"
                >
                  {{ category.name }}
                </span>
                <div v-if="!judge.categories.length" class="text-xs text-slate-400 italic py-1">Sin categorías asignadas.</div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </template>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from "vue"
import http from "@/api/http"

type JudgeSummary = {
  id: number
  name: string
  email: string
  is_president?: boolean
}

type CategoryAssignment = {
  id: number
  name: string
  province_name: string
  is_closed: boolean
  judges: JudgeSummary[]
  troupes: { id: number; name: string; parade_number: number; province_name: string }[]
}

type JudgeAssignment = {
  id: number
  name: string
  email: string
  is_president?: boolean
  categories: { id: number; name: string }[]
}

const loading = ref(false)
const error = ref("")
const categoryAssignments = ref<CategoryAssignment[]>([])
const judgeAssignments = ref<JudgeAssignment[]>([])

onMounted(loadAll)

async function loadAll() {
  loading.value = true
  error.value = ""
  try {
    const [categoriesRes, judgesRes, troupesRes] = await Promise.all([
      http.get("/admin/categories"),
      http.get("/admin/judges"),
      http.get("/admin/troupes"),
    ])
    const categories = categoriesRes.data || []
    const judges = judgesRes.data || []
    const troupes = troupesRes.data || []

    const categoryDetails = await Promise.all(
      categories.map(async (category: any) => {
        const { data } = await http.get(`/admin/categories/${category.id}/judges`)
        return {
          id: Number(category.id),
          name: String(category.name || ""),
          province_name: String(category?.province?.name || ""),
          is_closed: !!category.is_closed,
          judges: (data?.judges || [])
            .filter((judge: any) => !!judge.is_assigned)
            .map((judge: any) => ({
              id: Number(judge.id),
              name: String(judge.name || ""),
              email: String(judge.email || ""),
              is_president: !!judge.is_president,
            })),
          troupes: troupes
            .filter((troupe: any) => Number(troupe.category_id) === Number(category.id))
            .sort((a: any, b: any) => Number(a.parade_number || 0) - Number(b.parade_number || 0))
            .map((troupe: any) => ({
              id: Number(troupe.id),
              name: String(troupe.name || ""),
              parade_number: Number(troupe.parade_number || 0),
              province_name: String(troupe?.province?.name || ""),
            })),
        }
      })
    )

    const judgeDetails = await Promise.all(
      judges.map(async (judge: any) => {
        const { data } = await http.get(`/admin/judges/${judge.id}/categories`)
        const assignedIds = new Set((data?.category_ids || []).map((id: any) => Number(id)))
        return {
          id: Number(judge.id),
          name: String(judge.name || ""),
          email: String(judge.email || ""),
          is_president: !!judge.is_president,
          categories: categories
            .filter((category: any) => assignedIds.has(Number(category.id)))
            .map((category: any) => ({
              id: Number(category.id),
              name: String(category.name || ""),
            })),
        }
      })
    )

    categoryAssignments.value = categoryDetails
    judgeAssignments.value = judgeDetails
  } catch (e: any) {
    error.value = e?.response?.data?.message || "No se pudieron cargar las asignaciones."
  } finally {
    loading.value = false
  }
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
  background-color: #e2e8f0;
  border-radius: 10px;
}
</style>