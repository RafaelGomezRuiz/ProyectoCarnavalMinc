import { defineStore } from "pinia"
import http from "@/api/http"

export type Province = {
  id: number
  name: string
  code?: string | null
  is_active: boolean
}

export const useProvincesStore = defineStore("provinces", {
  state: () => ({
    items: [] as Province[],
    loading: false,
    error: "",
  }),
  actions: {
    async fetchAll() {
      this.loading = true
      this.error = ""
      try {
        const { data } = await http.get("/admin/provinces")
        this.items = data
      } catch (e: any) {
        this.error = e?.response?.data?.message || "Error cargando provincias"
      } finally {
        this.loading = false
      }
    },
    async create(payload: { name: string; code?: string; is_active?: boolean }) {
      const { data } = await http.post("/admin/provinces", payload)
      this.items.unshift(data)
      this.items.sort((a, b) => a.name.localeCompare(b.name))
    },
    async update(id: number, payload: Partial<{ name: string; code: string; is_active: boolean }>) {
      const { data } = await http.put(`/admin/provinces/${id}`, payload)
      this.items = this.items.map((p) => (p.id === id ? data : p)).sort((a, b) => a.name.localeCompare(b.name))
    },
    async remove(id: number) {
      await http.delete(`/admin/provinces/${id}`)
      this.items = this.items.filter((p) => p.id !== id)
    },
  },
})
