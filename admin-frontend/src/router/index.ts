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
import JudgeHistoryPage from "@/pages/admin/JudgeHistoryPage.vue"
import AssignmentsOverviewPage from "@/pages/admin/AssignmentsOverviewPage.vue"

import JudgeHome from "@/pages/judge/JudgeHome.vue"
import JudgeTroupesPage from "@/pages/judge/JudgeTroupesPage.vue"
import JudgeVotePage from "@/pages/judge/JudgeVotePage.vue"
import ResultsPage from "@/pages/admin/ResultsPage.vue"
import PresidentTieBreaksPage from "@/pages/president/PresidentTieBreaksPage.vue"
import PresidentReportesPage from "@/pages/president/PresidentReportesPage.vue"

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: "/login", component: LoginPage },

    {
      path: "/admin",
      component: AdminLayout,
      meta: { auth: true, role: "admin" },
      children: [
        { path: "", component: DashboardPage, meta: { readOnlyAdmin: true } },
        { path: "categories", component: CategoriesPage, meta: { readOnlyAdmin: true } },
        { path: "troupes", component: TroupesPage },
        { path: "provinces", component: ProvincesPage },
        { path: "criteria", component: CriteriaPage },
        { path: "judges", component: JudgesPage },
        { path: "assignments", component: AssignmentsOverviewPage, meta: { readOnlyAdmin: true } },
        { path: "judge-history", component: JudgeHistoryPage, meta: { readOnlyAdmin: true } },
        { path: "results", component: ResultsPage, meta: { readOnlyAdmin: true } },
        { path: "tie-breaks", component: PresidentTieBreaksPage, meta: { readOnlyAdmin: true } },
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

    {
      path: "/president",
      component: AdminLayout,
      meta: { auth: true, role: "president" },
      children: [
        { path: "", component: PresidentTieBreaksPage },
        { path: "reports", component: PresidentReportesPage },
      ],
    },

    { path: "/:pathMatch(.*)*", redirect: "/login" },
  ],
})

router.beforeEach((to) => {
  const auth = useAuthStore()

  if (to.meta?.auth && !auth.isAuthed) return "/login"

  const role = to.meta?.role as ("admin" | "judge" | "president" | undefined)
  const canAccessAdmin = role === "admin" && auth.canAccessAdmin
  const canAccessJudge = role === "judge" && auth.isJudge
  const canAccessPresident = role === "president" && auth.isPresident

  if (role && !canAccessAdmin && !canAccessJudge && !canAccessPresident) {
    if (auth.canAccessAdmin) return "/admin"
    if (auth.isPresident) return "/president"
    if (auth.isJudge) return "/judge"
    return "/login"
  }

  if (role === "admin" && auth.isReadOnlyAdmin) {
    const allowsReadOnly = to.matched.some((record) => record.meta?.readOnlyAdmin)
    if (!allowsReadOnly) return "/admin"
  }
})

export default router
