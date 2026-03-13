<template>
  <div class="space-y-5">
    <section class="panel-surface p-5">
      <div class="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p class="text-xs uppercase tracking-[0.16em] text-slate-500">Consulta de asignaciones</p>
          <h2 class="text-xl font-semibold text-slate-900">Categorías y jurados asignados</h2>
          <p class="mt-1 text-sm text-slate-600">Visualiza qué jurados y qué comparsas tiene cada categoría, y qué categorías tiene cada jurado.</p>
        </div>
        <button class="rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white shadow-sm" @click="loadAll">
          Refrescar
        </button>
      </div>
    </section>

    <div v-if="loading" class="panel-surface p-4 text-sm text-slate-600">Cargando asignaciones...</div>
    <div v-else-if="error" class="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{{ error }}</div>

    <template v-else>
      <section class="panel-surface p-5">
        <div class="flex items-center justify-between gap-3">
          <div>
            <h3 class="font-semibold text-slate-900">Por categoría</h3>
            <p class="text-sm text-slate-600">Cada categoría con los jurados que tiene asignados.</p>
          </div>
        </div>

        <div class="mt-4 grid gap-4 xl:grid-cols-2">
          <div v-for="category in categoryAssignments" :key="category.id" class="rounded-2xl border border-slate-200 bg-white p-4">
            <div class="flex items-center justify-between gap-3">
              <div>
                <h4 class="font-semibold text-slate-900">{{ category.name }}</h4>
                <p class="text-sm text-slate-600">{{ category.province_name || "Sin provincia" }}</p>
              </div>
              <span
                class="inline-flex rounded-full px-3 py-1 text-xs font-semibold"
                :class="category.is_closed ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'"
              >
                {{ category.is_closed ? "Cerrada" : "Abierta" }}
              </span>
            </div>

            <div class="mt-4 space-y-2">
              <div v-for="judge in category.judges" :key="judge.id" class="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
                <p class="text-sm font-medium text-slate-900">
                  {{ judge.name }}
                  <span v-if="judge.is_president" class="ml-2 text-xs text-amber-700">(Presidente)</span>
                </p>
                <p class="text-xs text-slate-600">{{ judge.email }}</p>
              </div>
              <div v-if="!category.judges.length" class="text-sm text-slate-600">Sin jurados asignados.</div>
            </div>

            <div class="mt-5">
              <p class="text-sm font-semibold text-slate-900">Comparsas</p>
              <div class="mt-3 space-y-2">
                <div v-for="troupe in category.troupes" :key="troupe.id" class="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
                  <p class="text-sm font-medium text-slate-900">#{{ troupe.parade_number }} - {{ troupe.name }}</p>
                  <p class="text-xs text-slate-600">{{ troupe.province_name || "Sin provincia" }}</p>
                </div>
                <div v-if="!category.troupes.length" class="text-sm text-slate-600">Sin comparsas registradas.</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section class="panel-surface p-5">
        <div class="flex items-center justify-between gap-3">
          <div>
            <h3 class="font-semibold text-slate-900">Por jurado</h3>
            <p class="text-sm text-slate-600">Cada jurado con las categorías que tiene asignadas.</p>
          </div>
        </div>

        <div class="mt-4 grid gap-4 xl:grid-cols-2">
          <div v-for="judge in judgeAssignments" :key="judge.id" class="rounded-2xl border border-slate-200 bg-white p-4">
            <div>
              <h4 class="font-semibold text-slate-900">
                {{ judge.name }}
                <span v-if="judge.is_president" class="ml-2 text-xs text-amber-700">(Presidente)</span>
              </h4>
              <p class="text-sm text-slate-600">{{ judge.email }}</p>
            </div>

            <div class="mt-4 flex flex-wrap gap-2">
              <span
                v-for="category in judge.categories"
                :key="category.id"
                class="inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700"
              >
                {{ category.name }}
              </span>
              <div v-if="!judge.categories.length" class="text-sm text-slate-600">Sin categorías asignadas.</div>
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
