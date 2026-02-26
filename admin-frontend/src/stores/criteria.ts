import { defineStore } from "pinia"
import http from "@/api/http"

export type Criterion = { id: number; name: string }

export const useCriteriaStore = defineStore("criteria", {
  state: () => ({
    items: [] as Criterion[],
    loading: false,
    error: "",
  }),
  actions: {
    async fetchAll() {
      this.loading = true
      this.error = ""
      try {
        const { data } = await http.get("/admin/criteria")
        this.items = data
      } catch (e: any) {
        this.error = e?.response?.data?.message || "Error cargando criterios"
      } finally {
        this.loading = false
      }
    },
    async create(payload: { name: string }) {
      const { data } = await http.post("/admin/criteria", payload)
      this.items.unshift(data)
    },
    async update(id: number, payload: { name: string }) {
      const { data } = await http.put(`/admin/criteria/${id}`, payload)
      this.items = this.items.map((x) => (x.id === id ? data : x))
    },
    async remove(id: number) {
      await http.delete(`/admin/criteria/${id}`)
      this.items = this.items.filter((x) => x.id !== id)
    },
  },
})