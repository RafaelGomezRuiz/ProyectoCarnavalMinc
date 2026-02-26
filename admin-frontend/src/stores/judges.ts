import { defineStore } from "pinia"
import http from "@/api/http"

export type Judge = { id: number; name: string; email: string; role: "judge" }
export type CategoryLite = { id: number; name: string; is_closed: boolean }

export const useJudgesStore = defineStore("judges", {
  state: () => ({
    judges: [] as Judge[],
    categories: [] as CategoryLite[],
    loading: false,
    error: "",
    // Mapa: categoryId -> judgeIds asignados (para limitar 3 por categoría)
    catToJudgeIds: {} as Record<number, number[]>,
  }),
  actions: {
    async fetchJudges() {
      this.loading = true
      this.error = ""
      try {
        const { data } = await http.get("/admin/judges")
        this.judges = data
      } catch (e: any) {
        this.error = e?.response?.data?.message || "Error cargando jurados"
      } finally {
        this.loading = false
      }
    },

    async fetchCategories() {
      // Reutilizamos endpoint admin categories
      const { data } = await http.get("/admin/categories")
      this.categories = data.map((c: any) => ({ id: c.id, name: c.name, is_closed: c.is_closed }))
    },

    async createJudge(payload: { name: string; email: string; password: string }) {
      const { data } = await http.post("/admin/judges", payload)
      this.judges.unshift(data)
    },

    async assignJudgeCategories(judgeId: number, categoryIds: number[]) {
      await http.post(`/admin/judges/${judgeId}/assign-categories`, { category_ids: categoryIds })
      // Nota: el API no devuelve asignaciones. Mantenemos estado UI local.
      // Si luego quieres un endpoint admin para ver asignaciones, lo añadimos.
    },

    // Helpers UI: mantener conteo por categoría (máx 3)
    rebuildCatCounts(assignments: Record<number, number[]>) {
      this.catToJudgeIds = assignments
    },
  },
})