<template>
  <div class="min-h-screen bg-slate-50">
    
    <aside class="fixed inset-y-0 left-0 z-20 w-64 bg-white flex flex-col border-r border-slate-200 shadow-sm">
      
      <div class="flex-shrink-0 h-16 flex items-center gap-3 px-6 border-b border-slate-100">
        <div class="flex h-8 w-8 items-center justify-center rounded bg-[#6F42C1]">
          <img alt="Ministerio de las Culturas" class="h-5 w-5 filter brightness-0 invert" src="/mincultura-icon.svg" />
        </div>
        <div>
          <p class="text-[10px] uppercase tracking-widest text-slate-400">Plataforma</p>
          <div class="text-sm font-bold text-[#6F42C1]">Carnaval 2026</div>
        </div>
      </div>

      <div class="flex-shrink-0 px-4 py-4 border-b border-slate-100 bg-slate-50/50">
        <p class="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2 px-2">Módulo</p>
        <div class="rounded-lg bg-[#007BFF] px-3 py-2 text-sm font-medium text-white shadow-sm text-center">
          {{ activeModuleLabel }}
        </div>
        
        <div v-if="auth.isReadOnlyAdmin" class="mt-2 rounded-lg bg-[#17A2B8]/10 px-3 py-1.5 text-xs font-medium text-[#17A2B8] border border-[#17A2B8]/20 text-center">
          Acceso de solo lectura
        </div>
      </div>

      <nav class="flex-1 overflow-y-auto px-3 py-3 space-y-1 custom-scrollbar">
        <RouterLink
          v-if="auth.canAccessAdmin"
          v-for="item in visibleAdminLinks"
          :key="item.to"
          v-slot="{ isActive, isExactActive, href, navigate }"
          :to="item.to"
          custom
        >
          <a :href="href" :class="navItemClass(item.exact ? isExactActive : isActive)" @click="navigate">
            <div :class="indicatorClass(item.exact ? isExactActive : isActive)"></div>
            <span>{{ item.label }}</span>
          </a>
        </RouterLink>

        <RouterLink
          v-else-if="auth.isPresident"
          v-for="item in presidentLinks"
          :key="item.to"
          v-slot="{ isActive, isExactActive, href, navigate }"
          :to="item.to"
          custom
        >
          <a :href="href" :class="navItemClass(item.exact ? isExactActive : isActive)" @click="navigate">
            <div :class="indicatorClass(item.exact ? isExactActive : isActive)"></div>
            <span>{{ item.label }}</span>
          </a>
        </RouterLink>

        <RouterLink
          v-else-if="auth.isJudge"
          v-for="item in judgeLinks"
          :key="item.to"
          v-slot="{ isActive, isExactActive, href, navigate }"
          :to="item.to"
          custom
        >
          <a :href="href" :class="navItemClass(item.exact ? isExactActive : isActive)" @click="navigate">
            <div :class="indicatorClass(item.exact ? isExactActive : isActive)"></div>
            <span>{{ item.label }}</span>
          </a>
        </RouterLink>
      </nav>
    </aside>

    <main class="pl-64 flex flex-col min-h-screen">
      
      <header class="sticky top-0 z-10 h-16 bg-white border-b border-slate-200 flex items-center justify-between px-8 shadow-sm">
        <h1 class="text-lg font-medium text-slate-800">Panel de Control</h1>

        <div class="flex items-center gap-6">
          <div class="text-right">
            <div class="text-sm font-semibold text-slate-800 truncate">{{ auth.user?.name }}</div>
            <div class="text-xs font-medium uppercase tracking-wider text-[#6F42C1]">{{ auth.user?.role }}</div>
          </div>
          <button
            class="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 transition hover:border-[#6F42C1] hover:text-[#6F42C1]"
            @click="handleLogout"
          >
            Salir
          </button>
        </div>
      </header>

      <div class="flex-1 p-8">
        <div v-if="auth.president" class="mb-6 rounded-lg border-l-4 border-[#00CCCC] bg-[#00CCCC]/10 p-4">
          <p class="text-sm text-slate-700 font-medium">
            Presidente del jurado: <span class="font-bold text-[#00CCCC]">{{ auth.president.name }}</span>
          </p>
        </div>
        
        <div class="bg-white rounded-lg shadow-sm border border-slate-200 min-h-[500px] p-6 sm:p-8 overflow-hidden">
          <RouterView />
        </div>
      </div>
    </main>

  </div>
</template>

<script setup lang="ts">
import { computed, onMounted } from "vue"
import { useAuthStore } from "@/stores/auth"
import { useRouter } from "vue-router"

const auth = useAuthStore()
const router = useRouter()

const adminLinks = [
  // Fíjate en el exact: true al final de esta línea
  { label: "Dashboard", to: "/admin", readOnly: true, exact: true },
  { label: "Categorías", to: "/admin/categories", readOnly: true },
  { label: "Comparsas", to: "/admin/troupes", readOnly: false },
  { label: "Provincias", to: "/admin/provinces", readOnly: false },
  { label: "Criterios", to: "/admin/criteria", readOnly: false },
  { label: "Jurados", to: "/admin/judges", readOnly: false },
  { label: "Asignaciones", to: "/admin/assignments", readOnly: true },
  { label: "Historial jurados", to: "/admin/judge-history", readOnly: true },
  { label: "Resultados", to: "/admin/results", readOnly: true },
  { label: "Desempates", to: "/admin/tie-breaks", readOnly: true },
  { label: "Cronómetro", to: "/admin/timer", readOnly: false },
]

// También se lo ponemos a la ruta base del jurado
const judgeLinks = [{ label: "Mis categorías", to: "/judge", exact: true }]

const presidentLinks = [
  // Y a la ruta base del presidente
  { label: "Desempates", to: "/president", exact: true },
  { label: "Reportes", to: "/president/reports" },
]

const activeModuleLabel = computed(() => {
  if (auth.canAccessAdmin) return auth.isReadOnlyAdmin ? "Consulta" : "Administración"
  if (auth.isPresident) return "Presidencia"
  return "Jurado"
})

const visibleAdminLinks = computed(() => {
  if (!auth.isReadOnlyAdmin) return adminLinks
  return adminLinks.filter((item) => item.readOnly)
})

onMounted(() => {
  if (auth.isAuthed) auth.fetchPresident()
})

function navItemClass(isActive: boolean) {
  return [
    "relative flex items-center rounded-md px-4 py-2.5 text-sm font-medium transition-all duration-200 overflow-hidden",
    isActive
      ? "bg-[#6F42C1] text-white shadow-sm"
      : "text-slate-600 hover:bg-slate-100 hover:text-[#6F42C1]",
  ]
}

function indicatorClass(isActive: boolean) {
  return [
    "absolute left-0 top-0 bottom-0 w-1 transition-all duration-200",
    isActive ? "bg-[#0DCAF0]" : "bg-transparent"
  ]
}

async function handleLogout() {
  try {
    await auth.logout()
  } finally {
    router.replace("/login")
  }
}
</script>

<style scoped>
.custom-scrollbar::-webkit-scrollbar {
  width: 4px;
}
.custom-scrollbar::-webkit-scrollbar-track {
  background: transparent;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background-color: #cbd5e1;
  border-radius: 10px;
}
</style>