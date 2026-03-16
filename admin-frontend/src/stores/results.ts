import { defineStore } from "pinia"
import http from "@/api/http"

export const useResultsStore = defineStore("results", {
  state: () => ({
    loading: false,
    error: "",
    category: null as any,
    filters: { order: "desc", top: null as number | null },
    ranking: [] as any[],
    perJudge: [] as any[],
  }),
  actions: {
    async fetchAllResults(filters: { order?: string; top?: number | null } = {}) {
      this.loading = true
      this.error = ""
      try {
        const params: Record<string, any> = {}
        if (filters.order) params.order = filters.order
        if (filters.top) params.top = filters.top

        const { data } = await http.get("/admin/results", { params })
        this.category = data.category
        this.filters = data.filters || { order: filters.order || "desc", top: filters.top || null }
        this.ranking = data.ranking || []
        this.perJudge = data.per_judge || []
      } catch (e: any) {
        this.error = e?.response?.data?.message || "Error cargando resultados"
      } finally {
        this.loading = false
      }
    },
    async fetchCategoryResults(categoryId: number, filters: { order?: string; top?: number | null } = {}) {
      this.loading = true
      this.error = ""
      try {
        const params: Record<string, any> = {}
        if (filters.order) params.order = filters.order
        if (filters.top) params.top = filters.top

        const { data } = await http.get(`/admin/categories/${categoryId}/results`, { params })
        this.category = data.category
        this.filters = data.filters || { order: filters.order || "desc", top: filters.top || null }
        this.ranking = data.ranking || []
        this.perJudge = data.per_judge || []
      } catch (e: any) {
        this.error = e?.response?.data?.message || "Error cargando resultados"
      } finally {
        this.loading = false
      }
    },
  },
})
