import { createRouter, createWebHistory } from "vue-router"
import { useAuthStore } from "@/stores/auth"

import LoginPage from "@/pages/LoginPage.vue"
import AdminLayout from "@/layouts/AdminLayout.vue"

import DashboardPage from "@/pages/admin/DashboardPage.vue"
import CategoriesPage from "@/pages/admin/CategoriesPage.vue"
import TroupesPage from "@/pages/admin/TroupesPage.vue"
import ProvincesPage from "@/pages/admin/ProvincesPage.vue"
import CriteriaPage from "@/pages/admin/CriteriaPage.vue"
import JudgesPage from "@/pages/admin/JudgesPage.vue"
import TimerPage from "@/pages/admin/TimerPage.vue"

import JudgeHome from "@/pages/judge/JudgeHome.vue"
import JudgeTroupesPage from "@/pages/judge/JudgeTroupesPage.vue"
import JudgeVotePage from "@/pages/judge/JudgeVotePage.vue"
import ResultsPage from "@/pages/admin/ResultsPage.vue"

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: "/login", component: LoginPage },

    {
      path: "/admin",
      component: AdminLayout,
      meta: { auth: true, role: "admin" },
      children: [
        { path: "", component: DashboardPage },
        { path: "categories", component: CategoriesPage },
        { path: "troupes", component: TroupesPage },
        { path: "provinces", component: ProvincesPage },
        { path: "criteria", component: CriteriaPage },
        { path: "judges", component: JudgesPage },
        { path: "results", component: ResultsPage },
        { path: "timer", component: TimerPage },
      ],
    },

    {
      path: "/judge",
      component: AdminLayout,
      meta: { auth: true, role: "judge" },
      children: [
        { path: "", component: JudgeHome },
        { path: "category/:categoryId/troupes", component: JudgeTroupesPage },
        { path: "vote/:categoryId/:troupeId", component: JudgeVotePage },
      ],
    },
    

    { path: "/:pathMatch(.*)*", redirect: "/login" },
  ],
})

router.beforeEach((to) => {
  const auth = useAuthStore()

  if (to.meta?.auth && !auth.isAuthed) return "/login"

  const role = to.meta?.role as ("admin" | "judge" | undefined)
  const canAccessAdmin = role === "admin" && auth.isAdminLike
  const canAccessJudge = role === "judge" && auth.isJudge

  if (role && !canAccessAdmin && !canAccessJudge) {
    if (auth.isAdminLike) return "/admin"
    if (auth.isJudge) return "/judge"
    return "/login"
  }
})

export default router
