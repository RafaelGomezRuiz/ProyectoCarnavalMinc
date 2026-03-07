import { defineStore } from "pinia"
import http from "@/api/http"

export type Category = {
  id: number
  name: string
  description?: string | null
  province_id?: number | null
  province?: { id: number; name: string } | null
  is_closed: boolean
  allow_vote_edit: boolean
}

export type CategoryJudge = {
  id: number
  name: string
  email: string
  role: "judge"
  is_president?: boolean
  is_assigned?: boolean
}

export const useCategoriesStore = defineStore("categories", {
  state: () => ({
    items: [] as Category[],
    loading: false,
    error: "",
  }),
  actions: {
    async fetchAll() {
      this.loading = true
      this.error = ""
      try {
        const { data } = await http.get("/admin/categories")
        this.items = data
      } catch (e: any) {
        this.error = e?.response?.data?.message || "Error cargando categorías"
      } finally {
        this.loading = false
      }
    },
    async create(payload: { name: string; description?: string; province_id?: number | null; allow_vote_edit?: boolean }) {
      const { data } = await http.post("/admin/categories", payload)
      this.items.unshift(data)
    },
    async update(id: number, payload: Partial<{ name: string; description: string; province_id: number | null; allow_vote_edit: boolean }>) {
      const { data } = await http.put(`/admin/categories/${id}`, payload)
      this.items = this.items.map((c) => (c.id === id ? data : c))
    },
    async remove(id: number) {
      await http.delete(`/admin/categories/${id}`)
      this.items = this.items.filter((c) => c.id !== id)
    },
    async closeCategory(id: number) {
      const { data } = await http.post(`/admin/categories/${id}/close`)
      // refresca categoría
      await this.fetchAll()
      return data // incluye ranking
    },
    async closeAllCategories() {
      const { data } = await http.post("/admin/categories/close-all")
      await this.fetchAll()
      return data as { message: string; closed_categories: Array<{ id: number; name: string }> }
    },
    async openAllCategories() {
      const { data } = await http.post("/admin/categories/open-all")
      await this.fetchAll()
      return data as { message: string; opened_categories: Array<{ id: number; name: string }> }
    },
    async getRanking(id: number) {
      const { data } = await http.get(`/admin/categories/${id}/ranking`)
      return data
    },
    async getCategoryJudges(id: number) {
      const { data } = await http.get(`/admin/categories/${id}/judges`)
      return data as { category_id: number; judge_ids: number[]; judges: CategoryJudge[] }
    },
    async assignCategoryJudges(id: number, judgeIds: number[]) {
      const { data } = await http.post(`/admin/categories/${id}/assign-judges`, { judge_ids: judgeIds })
      return data as { message: string; judge_ids: number[] }
    },
  },
})
