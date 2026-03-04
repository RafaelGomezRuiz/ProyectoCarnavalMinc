import { defineStore } from "pinia"
import http from "@/api/http"

export const useResultsStore = defineStore("results", {
  state: () => ({
    loading: false,
    error: "",
    category: null as any,
    ranking: [] as any[],
    perJudge: [] as any[],
  }),
  actions: {
    async fetchAllResults() {
      this.loading = true
      this.error = ""
      try {
        const { data } = await http.get("/admin/results")
        this.category = data.category
        this.ranking = data.ranking || []
        this.perJudge = data.per_judge || []
      } catch (e: any) {
        this.error = e?.response?.data?.message || "Error cargando resultados"
      } finally {
        this.loading = false
      }
    },
    async fetchCategoryResults(categoryId: number) {
      this.loading = true
      this.error = ""
      try {
        const { data } = await http.get(`/admin/categories/${categoryId}/results`)
        this.category = data.category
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
