import { defineStore } from "pinia"
import http from "@/api/http"

export type ProgressRow = {
  category_id: number
  category_name: string
  is_closed: boolean
  judges_assigned: number
  troupes: number
  criteria: number
  expected_votes: number
  actual_votes: number
  progress_percent: number
}

export const useDashboardStore = defineStore("dashboard", {
  state: () => ({
    rows: [] as ProgressRow[],
    loading: false,
    error: "",
  }),
  actions: {
    async fetchProgress() {
      this.loading = true
      this.error = ""
      try {
        const { data } = await http.get("/admin/dashboard/progress")
        this.rows = data
      } catch (e: any) {
        this.error = e?.response?.data?.message || "Error cargando progreso"
      } finally {
        this.loading = false
      }
    },
  },
})