import { defineStore } from "pinia"
import http from "@/api/http"

export type Troupe = {
  id: number
  name: string
  parade_number: number
  representative?: string | null
  category_id: number
  province_id?: number | null
  category?: { id: number; name: string; is_closed: boolean }
  province?: { id: number; name: string } | null
}

export const useTroupesStore = defineStore("troupes", {
  state: () => ({
    items: [] as Troupe[],
    loading: false,
    error: "",
  }),
  actions: {
    async fetchAll() {
      this.loading = true
      this.error = ""
      try {
        const { data } = await http.get("/admin/troupes")
        this.items = data
      } catch (e: any) {
        this.error = e?.response?.data?.message || "Error cargando comparsas"
      } finally {
        this.loading = false
      }
    },
    async create(payload: { name: string; parade_number: number; category_id: number; province_id?: number | null; representative?: string }) {
      const { data } = await http.post("/admin/troupes", payload)
      this.items.unshift(data)
    },
    async update(id: number, payload: Partial<{ name: string; parade_number: number; category_id: number; province_id: number | null; representative: string }>) {
      const { data } = await http.put(`/admin/troupes/${id}`, payload)
      this.items = this.items.map((t) => (t.id === id ? data : t))
    },
    async remove(id: number) {
      await http.delete(`/admin/troupes/${id}`)
      this.items = this.items.filter((t) => t.id !== id)
    },
  },
})
