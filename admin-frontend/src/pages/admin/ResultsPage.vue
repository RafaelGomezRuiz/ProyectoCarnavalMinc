<template>
  <div class="space-y-6 w-full">
    
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-100 pb-4">
      <div>
        <p class="text-[10px] font-bold uppercase tracking-widest text-[#6F42C1]">Reporte institucional</p>
        <h2 class="text-xl font-bold text-slate-800 tracking-tight mt-0.5">Resultados por categoría</h2>
        <p class="text-sm text-slate-500 mt-1">Consulta ranking consolidado, detalle por jurado y exportación en PDF.</p>
      </div>
      <button
        class="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-50 self-start sm:self-center flex-shrink-0"
        :disabled="!ranking.length"
        @click="printCurrentView"
      >
        Imprimir
      </button>
    </div>

    <div class="bg-slate-50/70 border border-slate-200/60 rounded-xl p-4 flex flex-wrap items-center gap-3">
      <div class="flex flex-col min-w-[180px] flex-1 sm:flex-none">
        <span class="text-[10px] font-bold uppercase text-slate-400 mb-1 ml-0.5">Categoría</span>
        <select
          v-model.number="categoryId"
          class="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 outline-none transition focus:border-[#6F42C1] focus:ring-2 focus:ring-[#6F42C1]/20"
        >
          <option :value="0">Todas las categorías</option>
          <option v-for="c in categories.items" :key="c.id" :value="c.id">
            {{ c.name }} {{ c.is_closed ? "(cerrada)" : "(abierta)" }}
          </option>
        </select>
      </div>

      <div class="flex flex-col min-w-[160px] flex-1 sm:flex-none">
        <span class="text-[10px] font-bold uppercase text-slate-400 mb-1 ml-0.5">Ordenación</span>
        <select
          v-model="sortOrder"
          class="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 outline-none transition focus:border-[#6F42C1] focus:ring-2 focus:ring-[#6F42C1]/20"
        >
          <option value="desc">Mayor puntaje primero</option>
          <option value="asc">Menor puntaje primero</option>
        </select>
      </div>

      <div class="flex flex-col min-w-[100px] flex-1 sm:flex-none">
        <span class="text-[10px] font-bold uppercase text-slate-400 mb-1 ml-0.5">Límite</span>
        <select
          v-model.number="topLimit"
          class="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 outline-none transition focus:border-[#6F42C1] focus:ring-2 focus:ring-[#6F42C1]/20"
        >
          <option :value="10">Top 10</option>
          <option :value="20">Top 20</option>
          <option :value="0">Todos</option>
        </select>
      </div>

      <div class="flex flex-col pt-5 w-full sm:w-auto">
        <button
          class="rounded-lg bg-[#6F42C1] px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#5a369e] disabled:opacity-50 h-[38px] flex items-center justify-center"
          @click="reload"
        >
          Cargar datos
        </button>
      </div>
    </div>

    <div class="space-y-2">
      <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Selección Rápida de Categoría</p>
      <div class="flex flex-wrap gap-2">
        <button
          class="rounded-full border px-3 py-1.5 text-xs font-semibold transition-all shadow-sm"
          :class="categoryId === 0 ? 'border-[#6F42C1] bg-[#6F42C1] text-white' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'"
          @click="selectCategory(0)"
        >
          Todas
        </button>
        <button
          v-for="c in categories.items"
          :key="`chip-${c.id}`"
          class="rounded-full border px-3 py-1.5 text-xs font-semibold transition-all shadow-sm"
          :class="categoryId === c.id ? 'border-[#6F42C1] bg-[#6F42C1] text-white' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'"
          @click="selectCategory(c.id)"
        >
          {{ c.name }}
        </button>
      </div>
    </div>

    <div class="flex flex-wrap items-center gap-2 text-xs">
      <span v-if="activeCategoryName" class="rounded-full bg-blue-50 border border-blue-100 px-3 py-1 font-semibold text-[#007BFF]">
        {{ activeCategoryName }}
      </span>
      <span class="rounded-full bg-slate-100 border border-slate-200/60 px-3 py-1 font-semibold text-slate-600">
        {{ sortOrder === "desc" ? "Orden: Mayor a Menor" : "Orden: Menor a Mayor" }}
      </span>
      <span class="rounded-full bg-slate-100 border border-slate-200/60 px-3 py-1 font-semibold text-slate-600">
        {{ topLimit > 0 ? `Top ${topLimit}` : "Mostrando: Todos" }}
      </span>
      <span
        v-if="st.category && st.category.is_closed !== null"
        class="rounded-full border px-3 py-1 font-semibold"
        :class="st.category.is_closed ? 'bg-emerald-50 border-emerald-100 text-emerald-700' : 'bg-amber-50 border-amber-100 text-amber-700'"
      >
        {{ st.category.is_closed ? "Categoría Cerrada" : "Categoría Abierta" }}
      </span>
    </div>

    <div v-if="st.loading" class="flex items-center gap-2 text-sm font-medium text-slate-500">
      <span class="animate-pulse h-2 w-2 rounded-full bg-[#007BFF]"></span> Cargando reporte estratégico...
    </div>
    <div v-if="st.error" class="rounded-lg border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-600">{{ st.error }}</div>

    <template v-if="ranking.length">
      
      <section class="space-y-3">
        <h3 class="text-xs font-bold uppercase tracking-wider text-slate-400">Acciones de reportes e impresión</h3>
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
          <div v-for="action in [
            { title: 'Ranking consolidado', toggle: () => showRankingReport = !showRankingReport, state: showRankingReport, exportFn: exportRankingPDF, hasToggle: true },
            { title: 'Listado de ganadores', toggle: () => showWinnersReport = !showWinnersReport, state: showWinnersReport, exportFn: exportWinnersListPDF, hasToggle: true },
            { title: 'Categoría y jurado', toggle: () => showJudgeMatrixReport = !showJudgeMatrixReport, state: showJudgeMatrixReport, exportFn: exportJudgeMatrixPDF, hasToggle: true },
            { title: 'Detalle por jurado', toggle: () => showPerJudgeReport = !showPerJudgeReport, state: showPerJudgeReport, exportFn: exportPerJudgePDF, hasToggle: true },
            { title: 'Reporte de máscara', exportFn: exportMaskReportPDF, hasToggle: false },
            { title: 'Gran Premio', exportFn: exportGrandPrizePDF, hasToggle: false },
          ]" :key="action.title" class="rounded-xl border border-slate-200 bg-slate-50/50 p-4 flex flex-col justify-between shadow-inner-sm">
            <p class="text-sm font-bold text-slate-800">{{ action.title }}</p>
            <div class="mt-3 flex gap-2">
              <button v-if="action.hasToggle" class="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex-1 transition" @click="action.toggle()">
                {{ action.state ? "Ocultar" : "Ver" }}
              </button>
              <button class="rounded-md bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 transition" :class="{'flex-1': !action.hasToggle}" @click="action.exportFn()">
                PDF
              </button>
            </div>
          </div>
        </div>
      </section>

      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div v-for="stat in [
          { label: 'Comparsas rankeadas', value: summary.totalTroupes, color: 'text-slate-900' },
          { label: 'Puntaje líder', value: summary.topScore, color: 'text-slate-900' },
          { label: 'Promedio ranking', value: summary.avgScore, color: 'text-slate-900' },
          { label: 'Jurados reportados', value: perJudge.length, color: 'text-slate-900' },
        ]" :key="stat.label" class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p class="text-xs font-bold uppercase tracking-wider text-slate-400">{{ stat.label }}</p>
          <p class="mt-2 text-2xl font-black tracking-tight" :class="stat.color">{{ stat.value }}</p>
        </div>
      </div>

      <div v-if="showRankingReport" class="grid grid-cols-1 gap-6 xl:grid-cols-12 items-stretch">
        
        <section class="rounded-xl border border-slate-200 bg-slate-50/50 p-5 shadow-sm xl:col-span-5 flex flex-col justify-between">
          <div>
            <div class="border-b border-slate-200/60 pb-2">
              <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Podio Oficial</p>
              <h3 class="text-base font-bold text-slate-800 mt-0.5">Primeros lugares</h3>
            </div>

            <div class="mt-5 flex flex-col sm:flex-row items-stretch sm:items-end justify-center gap-3 sm:h-[200px]">
              
              <div v-if="podiumSlots[0]" class="rounded-xl border border-slate-200 bg-slate-50/50 p-4 text-center shadow-sm flex-1 order-2 sm:order-1 h-auto sm:h-[160px] flex flex-col justify-between">
                <div>
                  <p class="text-[10px] font-bold uppercase tracking-wider text-slate-500">{{ podiumSlots[0].label }}</p>
                  <div v-if="podiumSlots[0].item" class="mt-1">
                    <p class="text-[11px] font-bold text-[#007BFF]">#{{ displayParadeNumber(podiumSlots[0].item.parade_number) }}</p>
                    <p class="mt-0.5 line-clamp-2 text-xs font-bold text-slate-800 leading-tight min-h-[2rem] flex items-center justify-center">{{ podiumSlots[0].item.troupe_name }}</p>
                  </div>
                  <p v-else class="mt-1 text-xs text-slate-400 italic">Sin datos</p>
                </div>
                <p v-if="podiumSlots[0].item" class="mt-1 text-base font-black text-slate-700">{{ podiumSlots[0].item.total_score }}</p>
              </div>

              <div v-if="podiumSlots[1]" class="rounded-xl border border-amber-200 bg-amber-50/50 ring-1 ring-amber-300 p-4 text-center shadow-sm flex-1 order-1 sm:order-2 h-auto sm:h-[175px] flex flex-col justify-between transform sm:scale-105 z-10">
                <div>
                  <p class="text-[10px] font-bold uppercase tracking-wider text-amber-700">{{ podiumSlots[1].label }}</p>
                  <div v-if="podiumSlots[1].item" class="mt-1">
                    <p class="text-[11px] font-bold text-[#6F42C1]">#{{ displayParadeNumber(podiumSlots[1].item.parade_number) }}</p>
                    <p class="mt-0.5 line-clamp-2 text-xs font-extrabold text-slate-900 leading-tight min-h-[2rem] flex items-center justify-center">{{ podiumSlots[1].item.troupe_name }}</p>
                  </div>
                  <p v-else class="mt-1 text-xs text-slate-400 italic">Sin datos</p>
                </div>
                <p v-if="podiumSlots[1].item" class="mt-1 text-xl font-black text-slate-950">{{ podiumSlots[1].item.total_score }}</p>
              </div>

              <div v-if="podiumSlots[2]" class="rounded-xl border border-orange-200 bg-orange-50/40 p-4 text-center shadow-sm flex-1 order-3 sm:order-3 h-auto sm:h-[130px] flex flex-col justify-between">
                <div>
                  <p class="text-[10px] font-bold uppercase tracking-wider text-orange-700">{{ podiumSlots[2].label }}</p>
                  <div v-if="podiumSlots[2].item" class="mt-1">
                    <p class="text-[11px] font-bold text-[#007BFF]">#{{ displayParadeNumber(podiumSlots[2].item.parade_number) }}</p>
                    <p class="mt-0.5 line-clamp-2 text-xs font-bold text-slate-800 leading-tight min-h-[2rem] flex items-center justify-center">{{ podiumSlots[2].item.troupe_name }}</p>
                  </div>
                  <p v-else class="mt-1 text-xs text-slate-400 italic">Sin datos</p>
                </div>
                <p v-if="podiumSlots[2].item" class="mt-1 text-sm font-extrabold text-slate-600">{{ podiumSlots[2].item.total_score }}</p>
              </div>

            </div>
          </div>

          <div class="mt-6 border-t border-slate-200/60 pt-4">
            <p class="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">Resumen analítico (Puntajes)</p>
            <div class="space-y-3 max-h-[160px] overflow-y-auto pr-1 custom-scrollbar">
              <div v-for="r in topBars" :key="r.troupe_id" class="space-y-1">
                <div class="flex items-center justify-between text-xs font-medium">
                  <span class="truncate text-slate-700 font-semibold">{{ r.troupe_name }}</span>
                  <span class="font-bold text-slate-900">{{ r.total_score }}</span>
                </div>
                <div class="h-2 rounded-full bg-slate-200/70 overflow-hidden">
                  <div
                    class="h-2 rounded-full bg-gradient-to-r from-amber-500 to-[#007BFF]"
                    :style="{ width: `${barWidth(r.total_score)}%` }"
                  ></div>
                </div>
              </div>
            </div>
          </div>
        </section> <section class="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden xl:col-span-7 flex flex-col">
          <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 px-5 py-4 bg-slate-50/20">
            <div>
              <h3 class="font-bold text-slate-800 text-sm">Ranking consolidado</h3>
              <p class="text-xs text-slate-500">Suma total de puntuaciones registrada por jurados.</p>
            </div>
            <button
              class="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition"
              :disabled="!ranking.length"
              @click="exportRankingPDF"
            >
              Descargar ranking
            </button>
          </div>
          <div class="overflow-x-auto flex-1">
            <table class="w-full text-left text-sm text-slate-600">
              <thead class="bg-slate-50 text-slate-900 border-b border-slate-200">
                <tr>
                  <th class="px-4 py-3 font-bold">Lugar</th>
                  <th class="px-4 py-3 font-bold">#</th>
                  <th class="px-4 py-3 font-bold">Comparsa</th>
                  <th class="px-4 py-3 font-bold">Categoría</th>
                  <th class="px-4 py-3 font-bold">Total</th>
                  <th class="px-4 py-3 font-bold">Jurados</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                <tr v-for="(r, idx) in ranking" :key="r.troupe_id" class="transition-colors hover:bg-slate-50/40">
                  <td class="px-4 py-3">
                    <span class="inline-flex min-w-8 items-center justify-center rounded-full px-2.5 py-0.5 text-xs font-bold" :class="rankBadgeClass(idx)">
                      {{ idx + 1 }}
                    </span>
                  </td>
                  <td class="px-4 py-3 font-mono text-xs text-slate-500">{{ displayParadeNumber(r.parade_number) }}</td>
                  <td class="px-4 py-3 font-semibold text-slate-900">{{ r.troupe_name }}</td>
                  <td class="px-4 py-3 text-xs font-medium text-slate-500">{{ r.category_name || "-" }}</td>
                  <td class="px-4 py-3 font-bold text-slate-900">{{ r.total_score }}</td>
                  <td class="px-4 py-3 font-semibold text-[#007BFF]">{{ r.judges_total }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <section v-if="showRankingReport" class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
        <div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-3">
          <div>
            <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Visualización ejecutiva</p>
            <h3 class="text-base font-bold text-slate-800 mt-0.5">Gráfico comparativo de puntuaciones</h3>
          </div>
          <p class="text-xs font-semibold text-slate-500 bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-full">Top {{ chartRows.length }} comparsas por puntaje total</p>
        </div>

        <div class="overflow-x-auto">
          <div class="min-w-[760px] rounded-xl border border-slate-100 bg-slate-50/30 p-4">
            <svg :viewBox="`0 0 ${chart.width} ${chart.height}`" class="h-[280px] w-full">
              <defs>
                <linearGradient id="scoreBar" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stop-color="#6F42C1" />
                  <stop offset="100%" stop-color="#007BFF" />
                </linearGradient>
                <linearGradient id="chartBg" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stop-color="#ffffff" />
                  <stop offset="100%" stop-color="#f8fafc" />
                </linearGradient>
              </defs>

              <rect x="0" y="0" :width="chart.width" :height="chart.height" rx="12" fill="url(#chartBg)" />

              <g v-for="tick in chartTicks" :key="`tick-${tick.value}`">
                <line :x1="chart.plotLeft" :x2="chart.plotRight" :y1="tick.y" :y2="tick.y" stroke="#e2e8f0" stroke-dasharray="4 4" stroke-width="1" />
                <text :x="chart.plotLeft - 12" :y="tick.y + 4" text-anchor="end" font-size="11" font-weight="600" fill="#94a3b8">
                  {{ tick.value }}
                </text>
              </g>

              <g>
                <line :x1="chart.plotLeft" :x2="chart.plotLeft" :y1="chart.plotTop" :y2="chart.plotBottom" stroke="#cbd5e1" stroke-width="1.2" />
                <line :x1="chart.plotLeft" :x2="chart.plotRight" :y1="chart.plotBottom" :y2="chart.plotBottom" stroke="#cbd5e1" stroke-width="1.2" />
              </g>

              <g v-for="(bar, idx) in chartBars" :key="bar.id">
                <text :x="bar.x + bar.width / 2" :y="chart.plotBottom + 18" text-anchor="middle" font-size="11" font-weight="700" fill="#475569">
                  {{ idx + 1 }}
                </text>
                <rect :x="bar.x" :y="bar.y" :width="bar.width" :height="bar.height" rx="6" fill="url(#scoreBar)" opacity="0.95" />
                <text :x="bar.x + bar.width / 2" :y="bar.y - 8" text-anchor="middle" font-size="12" font-weight="800" fill="#1e293b">
                  {{ bar.score }}
                </text>
              </g>
            </svg>

            <div class="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div v-for="(row, idx) in chartRows" :key="row.troupe_id" class="flex items-center justify-between rounded-xl border border-slate-200/70 bg-white px-4 py-2.5 shadow-inner-sm">
                <div class="min-w-0 pr-2">
                  <div class="font-bold text-slate-800 text-xs truncate">#{{ idx + 1 }} · {{ row.troupe_name }}</div>
                  <div class="text-[10px] font-semibold text-slate-400 mt-0.5">Desfile #{{ displayParadeNumber(row.parade_number) }}</div>
                </div>
                <div class="text-right flex-shrink-0">
                  <span class="font-extrabold text-sm text-[#6F42C1]">{{ row.total_score }}</span>
                  <span class="text-[10px] block font-bold text-slate-400">pts</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section v-if="showWinnersReport" class="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-100 px-5 py-4 bg-slate-50/20">
          <div>
            <h3 class="font-bold text-slate-800 text-sm">Listado de ganadores</h3>
            <p class="text-xs text-slate-500">Vista consolidada de podios por categoría (1er, 2do y 3er lugar).</p>
          </div>
          <div class="flex items-center gap-2 flex-shrink-0">
            <button class="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition" :disabled="!ranking.length" @click="exportWinnersListPDF">Descargar listado</button>
            <button class="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition" :disabled="categoryId === 0" @click="exportCategoryWinnersPDF">Descargar categoría</button>
          </div>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full text-left text-sm text-slate-600">
            <thead class="bg-slate-50 text-slate-900 border-b border-slate-200">
              <tr>
                <th class="px-5 py-3 font-bold">Categoría</th>
                <th class="px-5 py-3 font-bold text-amber-700">🥇 1er lugar</th>
                <th class="px-5 py-3 font-bold text-slate-700">🥈 2do lugar</th>
                <th class="px-5 py-3 font-bold text-orange-700">🥉 3er lugar</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              <tr v-for="row in winnersPreviewRows" :key="`win-${row.category_name}`" class="hover:bg-slate-50/50 transition">
                <td class="px-5 py-3 font-bold text-slate-800">{{ row.category_name }}</td>
                <td class="px-5 py-3 font-semibold text-slate-900">{{ row.first }}</td>
                <td class="px-5 py-3 text-slate-600">{{ row.second }}</td>
                <td class="px-5 py-3 text-slate-600">{{ row.third }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section v-if="showJudgeMatrixReport" class="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-100 px-5 py-4 bg-slate-50/20">
          <div>
            <h3 class="font-bold text-slate-800 text-sm">Reporte cruzado por categoría y jurado</h3>
            <p class="text-xs text-slate-500">Listado de comparsas mapeado fila por fila con las puntuaciones individuales.</p>
          </div>
          <button class="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition" :disabled="!judgeMatrixRows.length" @click="exportJudgeMatrixPDF">Descargar matriz</button>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full text-left text-sm text-slate-600 min-w-[980px]">
            <thead class="bg-slate-50 text-slate-900 border-b border-slate-200">
              <tr>
                <th v-if="categoryId === 0" class="px-4 py-3 font-bold">Categoría</th>
                <th class="px-4 py-3 font-bold">Número</th>
                <th class="px-4 py-3 font-bold">Comparsa</th>
                <th v-for="j in judgeMatrixHeader" :key="`head-${j}`" class="px-4 py-3 font-bold text-slate-500">{{ j }}</th>
                <th class="px-4 py-3 font-bold text-right text-[#6F42C1]">Total</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              <tr v-for="row in judgeMatrixRows" :key="`mx-${row.category_name}-${row.parade_number}-${row.troupe_name}`" class="hover:bg-slate-50/50 transition">
                <td v-if="categoryId === 0" class="px-4 py-3 font-semibold text-slate-600 text-xs">{{ row.category_name || "-" }}</td>
                <td class="px-4 py-3 font-mono text-xs text-slate-400">{{ displayParadeNumber(row.parade_number) }}</td>
                <td class="px-4 py-3 font-bold text-slate-800">{{ row.troupe_name }}</td>
                <td v-for="j in row.judge_scores" :key="`mx-${row.troupe_name}-${j.judge_name}`" class="px-4 py-3 font-semibold text-slate-700">
                  {{ j.score }}
                </td>
                <td class="px-4 py-3 text-right font-black text-slate-900">{{ row.total_score }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section v-if="showPerJudgeReport" class="rounded-xl border border-slate-200 bg-white shadow-sm p-5 space-y-4">
        <div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-100 pb-3">
          <div>
            <h3 class="font-bold text-slate-800 text-sm">Detalle desglosado por jurado</h3>
            <p class="text-xs text-slate-500">Transparencia y auditoría de calificaciones por comparsa y cada criterio evaluado.</p>
          </div>
          <div class="flex items-center gap-2 flex-shrink-0">
            <button class="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition" :disabled="!perJudge.length" @click="exportPerJudgePDF">Descargar detalle</button>
            <button class="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition" @click="toggleAllJudges">
              {{ allExpanded ? "Contraer todo" : "Expandir todo" }}
            </button>
          </div>
        </div>

        <div class="space-y-3">
          <div v-for="j in perJudge" :key="j.judge_id" class="rounded-xl border border-slate-200 bg-white overflow-hidden transition-all shadow-sm">
            <button
              class="flex w-full items-center justify-between gap-3 px-5 py-4 bg-slate-50/50 hover:bg-slate-50/80 transition text-left"
              @click="toggleJudge(j.judge_id)"
              type="button"
            >
              <div>
                <p class="font-bold text-slate-800 text-sm">{{ j.judge_name }}</p>
                <p class="text-xs text-slate-400 font-medium mt-0.5">{{ j.rows?.length || 0 }} comparsas calificadas</p>
              </div>
              <span class="text-xs font-bold text-[#007BFF] bg-blue-50 px-3 py-1 rounded-full border border-blue-100 shadow-sm">{{ isJudgeExpanded(j.judge_id) ? "Ocultar" : "Ver detalle" }}</span>
            </button>

            <div v-if="isJudgeExpanded(j.judge_id)" class="border-t border-slate-100 p-4 bg-white">
              <div class="overflow-x-auto">
                <table class="w-full text-left text-sm text-slate-600 min-w-[760px]">
                  <thead class="bg-slate-50 text-slate-900 border-b border-slate-200">
                    <tr>
                      <th class="px-4 py-2.5 font-bold">Comparsa</th>
                      <th class="px-4 py-2.5 font-bold">Categoría</th>
                      <th class="px-4 py-2.5 font-bold">Total</th>
                      <th class="px-4 py-2.5 font-bold">Criterios Individuales</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-slate-100">
                    <tr v-for="row in j.rows" :key="row.troupe_id" class="align-middle">
                      <td class="px-4 py-3 font-semibold text-slate-800">{{ row.troupe_name }}</td>
                      <td class="px-4 py-3 text-xs text-slate-500 font-medium">{{ row.category_name || "-" }}</td>
                      <td class="px-4 py-3 font-bold text-slate-900">{{ row.total }}</td>
                      <td class="px-4 py-3">
                        <div class="flex flex-wrap gap-1.5">
                          <span
                            v-for="c in row.by_criterion"
                            :key="c.criterion_id"
                            class="inline-flex items-center gap-1.5 rounded-md bg-slate-50 border border-slate-100 px-2.5 py-1 text-xs font-medium"
                          >
                            <span class="text-slate-500">{{ c.criterion_name }}</span>
                            <b class="text-slate-900 bg-slate-200/60 px-1 rounded font-bold">{{ c.score }}</b>
                          </span>
                        </div>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </section>
    </template>

    <div v-if="!st.loading && !ranking.length && !st.error" class="text-sm font-medium text-slate-500 text-center py-8 bg-slate-50 rounded-xl border border-dashed border-slate-200">
      No hay resultados consolidados para la selección actual.
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue"
import { useCategoriesStore } from "@/stores/categories"
import { useResultsStore } from "@/stores/results"
import { useAuthStore } from "@/stores/auth"
import http from "@/api/http"
import { jsPDF } from "jspdf"
import autoTable from "jspdf-autotable"

const categories = useCategoriesStore()
const st = useResultsStore()
const auth = useAuthStore()

const categoryId = ref<number>(0)
const sortOrder = ref<"asc" | "desc">("desc")
const topLimit = ref<number>(10)
const expandedJudgeIds = ref<number[]>([])
const showRankingReport = ref(true)
const showWinnersReport = ref(true)
const showJudgeMatrixReport = ref(true)
const showPerJudgeReport = ref(true)
const chartTopLimit = ref(8)

onMounted(async () => {
  await categories.fetchAll()
  await reload()
})

const fullRanking = computed<any[]>(() => st.ranking || [])
const ranking = computed<any[]>(() => {
  const rows = fullRanking.value.slice()
  rows.sort((a: any, b: any) => {
    const diff = sortOrder.value === "desc"
      ? Number(b.total_score || 0) - Number(a.total_score || 0)
      : Number(a.total_score || 0) - Number(b.total_score || 0)

    if (diff !== 0) return diff
    return String(a.troupe_name || "").localeCompare(String(b.troupe_name || ""))
  })

  return topLimit.value > 0 ? rows.slice(0, topLimit.value) : rows
})
const perJudge = computed<any[]>(() => st.perJudge || [])
const selectedCategory = computed(() => categories.items.find((c) => c.id === categoryId.value) || null)
const activeCategoryName = computed(() => {
  if (categoryId.value === 0) return "Todas las categorías"
  return selectedCategory.value?.name || st.category?.name || ""
})
const activeOrderLabel = computed(() => (sortOrder.value === "desc" ? "Mayor puntaje primero" : "Menor puntaje primero"))
const activeTopLabel = computed(() => (topLimit.value > 0 ? `Top ${topLimit.value}` : "All"))
const filterSummary = computed(() => `${activeCategoryName.value || "Todas las categorías"} | ${activeOrderLabel.value} | ${activeTopLabel.value}`)

const summary = computed(() => {
  const rows = ranking.value
  const total = rows.reduce((acc, r) => acc + Number(r.total_score || 0), 0)
  return {
    totalTroupes: rows.length,
    topScore: rows[0]?.total_score ?? 0,
    avgScore: rows.length ? Math.round((total / rows.length) * 100) / 100 : 0,
  }
})

const judgeColumns = computed(() =>
  perJudge.value
    .map((j: any) => ({
      judge_id: Number(j.judge_id),
      judge_name: String(j.judge_name || `Jurado ${j.judge_id}`),
    }))
    .sort((a, b) => a.judge_name.localeCompare(b.judge_name))
)

const judgeMatrixHeader = computed(() => judgeColumns.value.map((j) => j.judge_name))

const judgeMatrixRows = computed(() => {
  const scoreMap = new Map<string, number>()
  perJudge.value.forEach((judge: any) => {
    const judgeId = Number(judge.judge_id)
    ;(judge.rows || []).forEach((row: any) => {
      const troupeId = Number(row.troupe_id)
      scoreMap.set(`${troupeId}__${judgeId}`, Number(row.total || 0))
    })
  })

  return ranking.value.map((row: any) => ({
    category_id: Number(row.category_id || 0),
    category_name: String(row.category_name || ""),
    troupe_id: Number(row.troupe_id || 0),
    parade_number: row.parade_number ?? "",
    troupe_name: String(row.troupe_name || "-"),
    total_score: Number(row.total_score || 0),
    judge_scores: judgeColumns.value.map((judge) => ({
      judge_name: judge.judge_name,
      score: Number(scoreMap.get(`${Number(row.troupe_id)}__${judge.judge_id}`) || 0),
    })),
  }))
})

const winnersPreviewRows = computed(() => {
  const grouped = new Map<string, any[]>()
  ranking.value.forEach((r: any) => {
    const categoryName = String(r.category_name || "Sin categoría")
    if (!grouped.has(categoryName)) grouped.set(categoryName, [])
    grouped.get(categoryName)!.push(r)
  })

  return Array.from(grouped.entries())
    .map(([category_name, rows]) => {
      const ordered = rows
        .slice()
        .sort((a: any, b: any) => Number(b.total_score || 0) - Number(a.total_score || 0))
      return {
        category_name,
        first: ordered[0] ? `#${displayParadeNumber(ordered[0].parade_number)} ${ordered[0].troupe_name}` : "-",
        second: ordered[1] ? `#${displayParadeNumber(ordered[1].parade_number)} ${ordered[1].troupe_name}` : "-",
        third: ordered[2] ? `#${displayParadeNumber(ordered[2].parade_number)} ${ordered[2].troupe_name}` : "-",
      }
    })
    .sort((a, b) => a.category_name.localeCompare(b.category_name))
})

const maxScore = computed(() => {
  const max = Math.max(...ranking.value.map((r) => Number(r.total_score || 0)), 0)
  return max || 1
})

const podiumSlots = computed(() => {
  const first = ranking.value[0]
  const second = ranking.value[1]
  const third = ranking.value[2]
  return [
    { label: "2do lugar", item: second, cardClass: "border-slate-200 bg-slate-50/50", textClass: "text-slate-500 font-bold" },
    { label: "1er lugar", item: first, cardClass: "border-amber-200 bg-amber-50/50 ring-1 ring-amber-300", textClass: "text-amber-700 font-black" },
    { label: "3er lugar", item: third, cardClass: "border-orange-200 bg-orange-50/40", textClass: "text-orange-700 font-bold" },
  ]
})

const topBars = computed(() => ranking.value.slice(0, 8))
const chartRows = computed(() => ranking.value.slice(0, chartTopLimit.value))

const allExpanded = computed(() => {
  if (!perJudge.value.length) return false
  return perJudge.value.every((j) => expandedJudgeIds.value.includes(j.judge_id))
})

const signatureNames = computed(() =>
  Array.from(new Set([
    ...perJudge.value.map((j: any) => String(j.judge_name || "").trim()).filter(Boolean),
    String(auth.president?.name || "").trim(),
  ].filter(Boolean)))
)

function signatureRoleLabel(name: string) {
  return String(auth.president?.name || "").trim() === String(name || "").trim()
    ? "Presidente del Jurado"
    : "Jurado"
}

function drawSignatureBlocks(
  doc: jsPDF,
  names: string[],
  startY: number,
  marginX: number,
  rightX: number,
  minBottom = 120,
  options: { maxCols?: number; gap?: number; rowGap?: number; nameOffset?: number; roleOffset?: number } = {}
) {
  const cols = Math.min(options.maxCols ?? 3, names.length)
  const gap = options.gap ?? 22
  const blockW = (rightX - marginX - gap * (cols - 1)) / cols
  const rowGap = options.rowGap ?? 90
  const totalRows = Math.ceil(names.length / cols)
  const signaturesHeight = totalRows * rowGap
  const pageHeight = doc.internal.pageSize.getHeight()
  let y = Math.max(startY, pageHeight - minBottom - signaturesHeight)

  if (y + signaturesHeight > pageHeight - 24) {
    doc.addPage()
    y = 72
  }

  names.forEach((name, idx) => {
    const col = idx % cols
    const row = Math.floor(idx / cols)
    const x = marginX + col * (blockW + gap)
    const yRow = y + row * rowGap
    doc.setDrawColor(31, 41, 55)
    doc.setLineWidth(1.2)
    doc.line(x, yRow, x + blockW, yRow)
    doc.setFont("helvetica", "bold")
    doc.setFontSize(11.5)
    doc.text(name, x + blockW / 2, yRow + (options.nameOffset ?? 24), { align: "center", maxWidth: blockW - 10 })
    doc.setFont("helvetica", "normal")
    doc.text(signatureRoleLabel(name), x + blockW / 2, yRow + (options.roleOffset ?? 50), { align: "center", maxWidth: blockW - 10 })
  })
}

function signatureNamesForCategory(categoryName: string) {
  return Array.from(new Set(
    perJudge.value
      .filter((judge: any) => (judge.rows || []).some((row: any) => String(row.category_name || "") === String(categoryName || "")))
      .map((judge: any) => String(judge.judge_name || "").trim())
      .filter(Boolean)
  ))
}

function assignedJudgeNamesForCategory(categoryId: number | null, rows: any[]) {
  const troupeIds = new Set(rows.map((row) => Number(row.troupe_id || 0)))
  return Array.from(new Set(
    [
      ...perJudge.value
        .filter((judge: any) => (judge.rows || []).some((row: any) =>
          Number(row.category_id || 0) === Number(categoryId || 0)
          && troupeIds.has(Number(row.troupe_id || 0))
        ))
        .map((judge: any) => String(judge.judge_name || "").trim())
        .filter(Boolean),
      String(auth.president?.name || "").trim(),
    ].filter(Boolean)
  ))
}

function barWidth(score: number) {
  return Math.max(4, Math.round((Number(score || 0) / maxScore.value) * 100))
}

function rankBadgeClass(idx: number) {
  if (idx === 0) return "bg-amber-100 text-amber-800"
  if (idx === 1) return "bg-slate-200 text-slate-700"
  if (idx === 2) return "bg-orange-100 text-orange-800"
  return "bg-slate-100 text-slate-600"
}

function displayParadeNumber(value: unknown) {
  const numeric = Number(value)
  if (Number.isNaN(numeric)) return value ?? ""
  return numeric + 1
}

const chart = computed(() => {
  const width = 920
  const height = 360
  return {
    width,
    height,
    plotLeft: 56,
    plotRight: width - 20,
    plotTop: 24,
    plotBottom: height - 38,
  }
})

const chartMax = computed(() => {
  const values = chartRows.value.map((r) => Number(r.total_score || 0))
  const max = Math.max(...values, 0)
  if (max <= 10) return 10
  return Math.ceil(max / 10) * 10
})

const chartTicks = computed(() => {
  const ticks = 5
  const out: { value: number; y: number }[] = []
  const h = chart.value.plotBottom - chart.value.plotTop
  for (let i = 0; i <= ticks; i++) {
    const ratio = i / ticks
    out.push({
      value: Math.round((chartMax.value * (ticks - i)) / ticks),
      y: chart.value.plotTop + h * ratio,
    })
  }
  return out
})

const chartBars = computed(() => {
  const rows = chartRows.value
  if (!rows.length) return []

  const c = chart.value
  const plotWidth = c.plotRight - c.plotLeft
  const plotHeight = c.plotBottom - c.plotTop
  const gap = 14
  const barWidth = Math.max(26, (plotWidth - gap * (rows.length - 1)) / rows.length)

  return rows.map((row, idx) => {
    const score = Number(row.total_score || 0)
    const h = Math.max(6, (score / chartMax.value) * plotHeight)
    const x = c.plotLeft + idx * (barWidth + gap)
    const y = c.plotBottom - h
    return {
      id: row.troupe_id,
      score,
      x,
      y,
      width: barWidth,
      height: h,
    }
  })
})

function isJudgeExpanded(judgeId: number) {
  return expandedJudgeIds.value.includes(judgeId)
}

function toggleJudge(judgeId: number) {
  expandedJudgeIds.value = isJudgeExpanded(judgeId)
    ? expandedJudgeIds.value.filter((id) => id !== judgeId)
    : [...expandedJudgeIds.value, judgeId]
}

function toggleAllJudges() {
  expandedJudgeIds.value = allExpanded.value ? [] : perJudge.value.map((j) => j.judge_id)
}

async function selectCategory(id: number) {
  categoryId.value = id
  await reload()
}

async function reload() {
  expandedJudgeIds.value = []
  if (categoryId.value === 0) {
    if (typeof (st as any).fetchAllResults === "function") {
      await (st as any).fetchAllResults()
    } else {
      st.loading = true
      st.error = ""
      try {
        const { data } = await http.get("/admin/results")
        st.category = data.category
        st.ranking = data.ranking || []
        st.perJudge = data.per_judge || []
      } catch (e: any) {
        st.error = e?.response?.data?.message || "Error cargando resultados"
      } finally {
        st.loading = false
      }
    }
    return
  }
  await st.fetchCategoryResults(categoryId.value)
}

function exportPDF() {
  const rows = fullRanking.value
  if (!rows.length) return

  const doc = new jsPDF({ unit: "pt", format: "a4" })
  const pageWidth = doc.internal.pageSize.getWidth()
  const generatedAt = new Date().toLocaleString()

  doc.setFontSize(14)
  doc.text("Reporte de Premiación Carnaval", 40, 40)
  doc.setFontSize(10)
  doc.text(`Generado: ${generatedAt}`, 40, 58)
  doc.text(`Filtro: ${filterSummary.value}`, 40, 72)

  const grouped = new Map<string, any[]>()
  rows.forEach((r: any) => {
    const categoryName = String(r.category_name || "Sin categoría")
    if (!grouped.has(categoryName)) grouped.set(categoryName, [])
    grouped.get(categoryName)!.push(r)
  })

  const awardsBody: string[][] = []
  const orderedCategories = Array.from(grouped.keys()).sort((a, b) => a.localeCompare(b))
  orderedCategories.forEach((categoryName) => {
    const top = (grouped.get(categoryName) || [])
      .slice()
      .sort((a: any, b: any) => Number(b.total_score || 0) - Number(a.total_score || 0))
      .slice(0, 3)

    const labels = ["1er premio", "2do premio", "3er premio"]
    top.forEach((r: any, idx: number) => {
      awardsBody.push([
        categoryName,
        labels[idx] || `${idx + 1}to premio`,
        String(r.troupe_name || "-"),
        String(r.total_score || 0),
      ])
    })
  })

  autoTable(doc, {
    startY: 90,
    head: [["Categoría", "Premio", "Comparsa", "Puntaje"]],
    body: awardsBody,
    styles: { fontSize: 9, cellPadding: 5 },
    headStyles: { fillColor: [30, 41, 59] },
    margin: { left: 40, right: 40 },
  })

  const orderedGrandRows = rows
    .slice()
    .sort((a: any, b: any) => Number(b.total_score || 0) - Number(a.total_score || 0))
  const grand = orderedGrandRows[0]

  const nextY = (doc as any).lastAutoTable?.finalY ? (doc as any).lastAutoTable.finalY + 18 : 120
  doc.setFontSize(12)
  doc.text("Gran Premio", 40, nextY)

  autoTable(doc, {
    startY: nextY + 8,
    head: [["Reconocimiento", "Comparsa", "Categoría", "Puntaje"]],
    body: [[
      "Gran Premio Carnaval",
      String(grand?.troupe_name || "-"),
      String(grand?.category_name || "-"),
      String(grand?.total_score || 0),
    ]],
    styles: { fontSize: 10, cellPadding: 6 },
    headStyles: { fillColor: [15, 118, 110] },
    margin: { left: 40, right: 40 },
    tableWidth: pageWidth - 80,
  })

  const fileName = categoryId.value === 0
    ? "reporte_premiacion_todas_las_categorias.pdf"
    : `reporte_premiacion_categoria_${categoryId.value}.pdf`
  doc.save(fileName)
}

function exportWinnersListPDF() {
  const rows = fullRanking.value
  if (!rows.length) return

  const doc = new jsPDF({ unit: "pt", format: "a4" })
  const pageWidth = doc.internal.pageSize.getWidth()
  const pageHeight = doc.internal.pageSize.getHeight()
  const marginX = 40
  const rightX = pageWidth - marginX
  const colLabelX = marginX + 130
  const colScoreX = marginX + 190
  const colNameX = marginX + 335
  const rowHeight = 20
  const blockGap = 12
  const colorGreen = [112, 173, 71] as const
  const colorSoftGreen = [198, 224, 180] as const
  const colorText = [15, 23, 42] as const
  const generatedAt = new Date().toLocaleString()
  const eventYear = new Date().getFullYear()

  let y = 42
  doc.setTextColor(...colorText)
  doc.setFontSize(14)
  doc.setFont("helvetica", "bold")
  doc.text("Departamento de Folklore (DINAFOLK)", pageWidth / 2, y, { align: "center" })
  y += 22
  doc.setFontSize(11)
  doc.text(`DESFILE NACIONAL DE CARNAVAL ${eventYear}`, pageWidth / 2, y, { align: "center" })
  y += 16
  doc.setFontSize(15)
  doc.text("LISTA DE GANADORES", pageWidth / 2, y, { align: "center" })
  y += 18
  doc.setFontSize(10)
  doc.setFont("helvetica", "normal")
  doc.text(`Generado: ${generatedAt}`, pageWidth / 2, y, { align: "center" })
  y += 12
  doc.text(`Filtro: ${filterSummary.value}`, pageWidth / 2, y, { align: "center" })
  y += 20

  const drawTableHeader = () => {
    doc.setFillColor(...colorSoftGreen)
    doc.rect(colScoreX - 8, y - 10, rightX - (colScoreX - 8), 20, "F")
    doc.setFontSize(10)
    doc.setFont("helvetica", "bold")
    doc.text("Calificación", colScoreX, y + 4)
    doc.text("Nombre de la Comparsa", colNameX, y + 4)
    y += 18
  }
  drawTableHeader()

  const grouped = new Map<string, any[]>()
  rows.forEach((r: any) => {
    const categoryName = String(r.category_name || "Sin categoría")
    if (!grouped.has(categoryName)) grouped.set(categoryName, [])
    grouped.get(categoryName)!.push(r)
  })

  const labels = ["1er lugar:", "2do lugar:", "3er lugar:"]
  const categoriesOrdered = Array.from(grouped.keys()).sort((a, b) => a.localeCompare(b))

  const ensurePage = (nextLines: number) => {
    const needed = nextLines * rowHeight
    if (y + needed < pageHeight - 155) return
    doc.addPage()
    y = 44
    drawTableHeader()
  }

  categoriesOrdered.forEach((categoryName) => {
    ensurePage(6)

    const ordered = (grouped.get(categoryName) || [])
      .slice()
      .sort((a: any, b: any) => Number(b.total_score || 0) - Number(a.total_score || 0))
    const top = ordered.slice(0, 3)

    doc.setFillColor(...colorGreen)
    doc.rect(marginX, y + 2, 132, rowHeight * 3 + 8, "F")
    doc.setTextColor(255, 255, 255)
    doc.setFont("helvetica", "bold")
    doc.setFontSize(8.5)
    doc.text(categoryName.toUpperCase(), marginX + 66, y + rowHeight * 2, { align: "center", maxWidth: 120 })
    doc.setTextColor(...colorText)
    doc.setFontSize(10)

    labels.forEach((label, idx) => {
      const winner = top[idx]
      const rowY = y + rowHeight * (idx + 1)
      doc.setFont("helvetica", "bold")
      doc.text(label, colLabelX, rowY)
      doc.setFont("helvetica", "normal")
      doc.text(String(winner?.total_score ?? "-"), colScoreX, rowY)
      doc.text(String(winner?.troupe_name ?? "-"), colNameX, rowY, { maxWidth: rightX - colNameX })
      doc.line(colScoreX - 2, rowY + 4, colNameX - 12, rowY + 4)
      doc.line(colNameX - 2, rowY + 4, rightX, rowY + 4)
    })

    y += rowHeight * 4 + blockGap
  })

  ensurePage(3)
  const orderedGrandRows = rows
    .slice()
    .sort((a: any, b: any) => Number(b.total_score || 0) - Number(a.total_score || 0))
  const grand = orderedGrandRows[0]

  doc.setFillColor(...colorGreen)
  doc.rect(marginX, y + 4, 132, rowHeight + 6, "F")
  doc.setFillColor(...colorSoftGreen)
  doc.rect(colScoreX - 8, y + 4, rightX - (colScoreX - 8), rowHeight + 6, "F")
  doc.setTextColor(255, 255, 255)
  doc.setFont("helvetica", "bold")
  doc.text("GRAN PREMIO", marginX + 66, y + rowHeight - 1, { align: "center" })
  doc.setTextColor(...colorText)
  doc.setFont("helvetica", "bold")
  doc.text("1er lugar:", colLabelX, y + rowHeight - 1)
  doc.setFont("helvetica", "normal")
  doc.text(String(grand?.total_score ?? "-"), colScoreX, y + rowHeight - 1)
  doc.text(String(grand?.troupe_name ?? "-"), colNameX, y + rowHeight - 1, { maxWidth: rightX - colNameX })
  doc.line(colScoreX - 2, y + rowHeight + 3, colNameX - 12, y + rowHeight + 3)
  doc.line(colNameX - 2, y + rowHeight + 3, rightX, y + rowHeight + 3)
  y += rowHeight + 42

  const judges = signatureNames.value
  if (judges.length) {
    const signatureRows = Math.ceil(judges.length / 3)
    ensurePage(signatureRows * 5 + 3)
    y += 48
    drawSignatureBlocks(doc, judges, y, marginX, rightX, 110)
  }

  const suffix = categoryId.value === 0 ? "todas_las_categorias" : `categoria_${categoryId.value}`
  doc.save(`lista_ganadores_${suffix}.pdf`)
}

async function exportCategoryWinnersPDF() {
  if (categoryId.value === 0) {
    alert("Selecciona una categoría para generar el reporte.")
    return
  }

  await st.fetchCategoryResults(categoryId.value, {
    order: sortOrder.value,
    top: topLimit.value > 0 ? topLimit.value : null,
  })
  if (st.error) {
    alert(st.error)
    return
  }

  const rows = ranking.value
  if (!rows.length) {
    alert("No hay resultados disponibles para esta categoría.")
    return
  }

  const categoryName = selectedCategory.value?.name || st.category?.name || "Sin categoría"
  const orderedRows = rows
    .slice()
    .sort((a: any, b: any) => Number(b.total_score || 0) - Number(a.total_score || 0))
  const top = orderedRows.slice(0, 3)

  const doc = new jsPDF({ unit: "pt", format: "a4" })
  const pageWidth = doc.internal.pageSize.getWidth()
  const marginX = 46
  const rightX = pageWidth - marginX
  const colorGreen = [22, 128, 71] as const
  const colorText = [15, 23, 42] as const
  const year = new Date().getFullYear()

  let y = 58
  doc.setDrawColor(...colorGreen)
  doc.setLineWidth(2)
  doc.rect(marginX, y - 18, rightX - marginX, 78)

  doc.setTextColor(...colorText)
  doc.setFont("helvetica", "bold")
  doc.setFontSize(20)
  doc.text("Departamento de Folklore (DINAFOLK)", pageWidth / 2, y + 29, { align: "center" })

  y += 88
  doc.setFontSize(14)
  doc.text(`DESFILE NACIONAL DE CARNAVAL ${year}`, pageWidth / 2, y, { align: "center" })
  y += 22
  doc.setFontSize(16)
  doc.text("LISTA DE GANADORES", pageWidth / 2, y, { align: "center" })

  y += 74
  const categoryBoxX = marginX + 22
  const categoryBoxY = y - 8
  const categoryBoxW = 176
  const categoryBoxH = 92
  doc.setDrawColor(...colorGreen)
  doc.setLineWidth(1.2)
  doc.rect(categoryBoxX, categoryBoxY, categoryBoxW, categoryBoxH)
  doc.setFontSize(12.5)
  doc.setFont("helvetica", "bold")
  doc.text(categoryName.toUpperCase(), categoryBoxX + categoryBoxW / 2, categoryBoxY + categoryBoxH / 2 + 4, {
    align: "center",
    maxWidth: categoryBoxW - 12,
  })

  const labelX = categoryBoxX + categoryBoxW + 28
  const lineStartX = labelX + 82
  const lineEndX = rightX
  const labels = ["1er lugar:", "2do lugar:", "3er lugar:"]
  const rowGap = 34

  labels.forEach((label, idx) => {
    const rowY = y + idx * rowGap
    doc.setFont("helvetica", "bold")
    doc.setFontSize(13)
    doc.text(label, labelX, rowY)
    doc.setFont("helvetica", "normal")
    const winner = top[idx]
    const text = winner?.troupe_name ? String(winner.troupe_name) : ""
    if (text) {
      doc.text(text, lineStartX + 8, rowY, { maxWidth: lineEndX - lineStartX - 14 })
    }
  })

  const judges = signatureNames.value
  if (judges.length) {
    drawSignatureBlocks(doc, judges, 608, marginX, rightX, 90)
  }

  doc.save(`reporte_categoria_${categoryId.value}_ganadores.pdf`)
}

function exportRankingPDF() {
  if (!fullRanking.value.length) return
  const doc = new jsPDF({ unit: "pt", format: "a4" })
  const generatedAt = new Date().toLocaleString()
  doc.setFontSize(14)
  doc.text("Ranking Consolidado", 40, 40)
  doc.setFontSize(10)
  doc.text(`Generado: ${generatedAt}`, 40, 58)
  doc.text(`Filtro: ${filterSummary.value}`, 40, 72)

  const body = fullRanking.value.map((r: any, idx: number) => [
    String(idx + 1),
    String(displayParadeNumber(r.parade_number)),
    String(r.troupe_name ?? "-"),
    String(r.category_name ?? "-"),
    String(r.total_score ?? 0),
    String(r.judges_total ?? 0),
  ])

  autoTable(doc, {
    startY: 88,
    head: [["Lugar", "NÚMERO", "COMPARSA", "CATEGORÍA", "TOTAL", "JURADOS"]],
    body,
    styles: { fontSize: 9, cellPadding: 4 },
    headStyles: { fillColor: [30, 41, 59] },
    margin: { left: 40, right: 40 },
  })

  const suffix = categoryId.value === 0 ? "todas_las_categorias" : `categoria_${categoryId.value}`
  doc.save(`ranking_${suffix}.pdf`)
}

async function exportJudgeMatrixPDF() {
  if (!perJudge.value.length || !fullRanking.value.length) return
  const doc = new jsPDF({ unit: "pt", format: "a4", orientation: "landscape" })
  const generatedAt = new Date().toLocaleString()
  const marginX = 40
  const rightX = doc.internal.pageSize.getWidth() - 40
  const scoreMap = new Map<string, number>()
  perJudge.value.forEach((judge: any) => {
    const judgeId = Number(judge.judge_id)
    ;(judge.rows || []).forEach((judgeRow: any) => {
      scoreMap.set(`${Number(judgeRow.troupe_id)}__${judgeId}`, Number(judgeRow.total || 0))
    })
  })

  const allJudgeMatrixRows = fullRanking.value.map((row: any) => ({
    category_id: Number(row.category_id || 0),
    category_name: String(row.category_name || ""),
    troupe_id: Number(row.troupe_id || 0),
    parade_number: row.parade_number ?? "",
    troupe_name: String(row.troupe_name || "-"),
    total_score: Number(row.total_score || 0),
    judge_scores: judgeColumns.value.map((judge) => ({
      judge_name: judge.judge_name,
      score: Number(scoreMap.get(`${Number(row.troupe_id)}__${judge.judge_id}`) || 0),
    })),
  }))

  const judgeNames = judgeColumns.value.map((j) => j.judge_name)
  const groupedRows = categoryId.value === 0
    ? Array.from(
        allJudgeMatrixRows.reduce((map, row) => {
          const key = String(row.category_id || 0)
          if (!map.has(key)) map.set(key, { categoryId: row.category_id, categoryName: row.category_name || "Sin categoría", rows: [] as any[] })
          map.get(key)!.rows.push(row)
          return map
        }, new Map<string, { categoryId: number; categoryName: string; rows: any[] }>()).values()
      )
    : [{ categoryId: categoryId.value, categoryName: activeCategoryName.value || "Sin categoría", rows: allJudgeMatrixRows }]

  const categoryJudgeMap = new Map<number, string[]>()
  await Promise.all(
    groupedRows
      .filter(({ categoryId: groupedCategoryId }) => Number(groupedCategoryId || 0) > 0)
      .map(async ({ categoryId: groupedCategoryId }) => {
        const data = await categories.getCategoryJudges(Number(groupedCategoryId))
        const names = (data.judges || [])
          .filter((judge) => judge.is_assigned)
          .map((judge) => String(judge.name || "").trim())
          .filter(Boolean)
        categoryJudgeMap.set(Number(groupedCategoryId), Array.from(new Set([
          ...names,
          String(auth.president?.name || "").trim(),
        ].filter(Boolean))))
      })
  )

  groupedRows.forEach(({ categoryId: groupedCategoryId, categoryName, rows }, index) => {
    if (index > 0) doc.addPage()

    doc.setFontSize(14)
    doc.text("Reporte por categoría y jurado", 40, 40)
    doc.setFontSize(10)
    doc.text(`Generado: ${generatedAt}`, 40, 58)
    doc.text(`Categoría: ${categoryName}`, 40, 72)

    const head = ["NÚMERO", "COMPARSA", ...judgeNames, "TOTAL"]
    const body = rows.map((row) => [
      String(displayParadeNumber(row.parade_number)),
      String(row.troupe_name || "-"),
      ...row.judge_scores.map((j) => String(j.score ?? 0)),
      String(row.total_score ?? 0),
    ])

    autoTable(doc, {
      startY: 88,
      head: [head],
      body,
      styles: { fontSize: 8, cellPadding: 4 },
      headStyles: { fillColor: [30, 41, 59] },
      margin: { left: marginX, right: 40 },
    })

    const judges = categoryJudgeMap.get(Number(groupedCategoryId)) || assignedJudgeNamesForCategory(groupedCategoryId, rows)
    if (judges.length) {
      const finalY = ((doc as any).lastAutoTable?.finalY || 88) + 28
      drawSignatureBlocks(doc, judges, finalY + 24, marginX, rightX, 110, {
        maxCols: 4,
        gap: 16,
        rowGap: 72,
        nameOffset: 18,
        roleOffset: 40,
      })
    }
  })

  const suffix = categoryId.value === 0 ? "todas_las_categorias" : `categoria_${categoryId.value}`
  doc.save(`reporte_categoria_jurado_${suffix}.pdf`)
}

function exportPerJudgePDF() {
  if (!perJudge.value.length) return
  const doc = new jsPDF({ unit: "pt", format: "a4", orientation: "landscape" })
  const generatedAt = new Date().toLocaleString()
  doc.setFontSize(14)
  doc.text("Detalle por jurado", 40, 40)
  doc.setFontSize(10)
  doc.text(`Generado: ${generatedAt}`, 40, 58)
  doc.text(`Filtro: ${filterSummary.value}`, 40, 72)

  const body: string[][] = []
  perJudge.value.forEach((judge: any) => {
    const judgeName = String(judge.judge_name || `Jurado ${judge.judge_id}`)
    ;(judge.rows || []).forEach((row: any) => {
      const detail = (row.by_criterion || [])
        .map((c: any) => `${c.criterion_name}: ${c.score}`)
        .join(" | ")
      body.push([
        judgeName,
        String(row.category_name || "-"),
        String(displayParadeNumber(row.parade_number)),
        String(row.troupe_name || "-"),
        String(row.total ?? 0),
        detail,
      ])
    })
  })

  autoTable(doc, {
    startY: 88,
    head: [["JURADO", "CATEGORÍA", "NÚMERO", "COMPARSA", "TOTAL", "DETALLE"]],
    body,
    styles: { fontSize: 8, cellPadding: 4 },
    headStyles: { fillColor: [30, 41, 59] },
    margin: { left: 40, right: 40 },
  })

  const suffix = categoryId.value === 0 ? "todas_las_categorias" : `categoria_${categoryId.value}`
  doc.save(`detalle_jurados_${suffix}.pdf`)
}

function exportMaskReportPDF() {
  const doc = new jsPDF({ unit: "pt", format: "a4" })
  const pageWidth = doc.internal.pageSize.getWidth()
  const pageHeight = doc.internal.pageSize.getHeight()
  const generatedAt = new Date().toLocaleString()

  const marginX = 40
  const rightX = pageWidth - marginX
  const colLabelX = marginX + 130
  const colProvinceX = marginX + 190
  const colMaskX = marginX + 325
  const rowHeight = 20
  const colorSoftGreen = [198, 224, 180] as const
  const colorText = [15, 23, 42] as const
  const eventYear = new Date().getFullYear()

  let y = 42
  doc.setTextColor(...colorText)
  doc.setFontSize(14)
  doc.setFont("helvetica", "bold")
  doc.text("Departamento de Folklore (DINAFOLK)", pageWidth / 2, y, { align: "center" })
  y += 22
  doc.setFontSize(11)
  doc.text(`DESFILE NACIONAL DE CARNAVAL ${eventYear}`, pageWidth / 2, y, { align: "center" })
  y += 16
  doc.setFontSize(15)
  doc.text("LISTA DE GANADORES DE MÁSCARA", pageWidth / 2, y, { align: "center" })
  y += 18
  doc.setFontSize(10)
  doc.setFont("helvetica", "normal")
  doc.text(`Generado: ${generatedAt}`, pageWidth / 2, y, { align: "center" })
  y += 20

  doc.setFillColor(...colorSoftGreen)
  doc.rect(colProvinceX - 8, y - 10, rightX - (colProvinceX - 8), 20, "F")
  doc.setFontSize(10)
  doc.setFont("helvetica", "bold")
  doc.text("Provincia", colProvinceX, y + 4)
  doc.text("Máscara", colMaskX, y + 4)
  y += 18

  const winners = [
    ["1er Lugar", "Santiago", "Un Caballo Lechón en Heno"],
    ["2do Lugar", "La Vega", "Diablo Real"],
    ["3er Lugar", "San Juan", "Las 21 Divisiones"],
  ] as const

  doc.setFontSize(11)
  winners.forEach(([label, province, mask]) => {
    doc.setFont("helvetica", "bold")
    doc.text(label, colLabelX, y + 4)
    doc.setFont("helvetica", "normal")
    doc.text(province, colProvinceX, y + 4)
    doc.text(mask, colMaskX, y + 4, { maxWidth: rightX - colMaskX })
    y += rowHeight
  })

  const footerY = Math.max(y + 48, pageHeight - 220)
  const signatures = Array.from(new Set([
    "Ana María Henríquez",
    "Awilda Reyes",
    "Edis Sánchez",
    String(auth.president?.name || "").trim(),
  ].filter(Boolean)))
  drawSignatureBlocks(doc, signatures, footerY, marginX, rightX, 80)

  doc.save("reporte_mascara.pdf")
}

function exportGrandPrizePDF() {
  const rows = fullRanking.value
  if (!rows.length) return

  const grand = rows
    .slice()
    .sort((a: any, b: any) => Number(b.total_score || 0) - Number(a.total_score || 0))[0]

  const judges = signatureNames.value
  const doc = new jsPDF({ unit: "pt", format: "a4" })
  const pageWidth = doc.internal.pageSize.getWidth()
  const pageHeight = doc.internal.pageSize.getHeight()
  const marginX = 40
  const rightX = pageWidth - marginX
  const colLabelX = marginX + 130
  const colScoreX = marginX + 190
  const colNameX = marginX + 335
  const rowHeight = 20
  const colorGreen = [112, 173, 71] as const
  const colorSoftGreen = [198, 224, 180] as const
  const colorText = [15, 23, 42] as const
  const generatedAt = new Date().toLocaleString()
  const eventYear = new Date().getFullYear()

  let y = 42
  doc.setTextColor(...colorText)
  doc.setFontSize(14)
  doc.setFont("helvetica", "bold")
  doc.text("Departamento de Folklore (DINAFOLK)", pageWidth / 2, y, { align: "center" })
  y += 22
  doc.setFontSize(11)
  doc.text(`DESFILE NACIONAL DE CARNAVAL ${eventYear}`, pageWidth / 2, y, { align: "center" })
  y += 16
  doc.setFontSize(15)
  doc.text("GRAN PREMIO", pageWidth / 2, y, { align: "center" })
  y += 18
  doc.setFontSize(10)
  doc.setFont("helvetica", "normal")
  doc.text(`Generado: ${generatedAt}`, pageWidth / 2, y, { align: "center" })
  y += 12
  doc.text(`Filtro: ${filterSummary.value}`, pageWidth / 2, y, { align: "center" })
  y += 20

  doc.setFillColor(...colorGreen)
  doc.rect(marginX, y + 4, 132, rowHeight + 6, "F")
  doc.setFillColor(...colorSoftGreen)
  doc.rect(colScoreX - 8, y + 4, rightX - (colScoreX - 8), rowHeight + 6, "F")
  doc.setTextColor(255, 255, 255)
  doc.setFont("helvetica", "bold")
  doc.text("GANADOR", marginX + 66, y + rowHeight - 1, { align: "center" })
  doc.setTextColor(...colorText)
  doc.setFont("helvetica", "bold")
  doc.text("1er lugar:", colLabelX, y + rowHeight - 1)
  doc.setFont("helvetica", "normal")
  doc.text(String(grand?.total_score ?? "-"), colScoreX, y + rowHeight - 1)
  doc.text(String(grand?.troupe_name ?? "-"), colNameX, y + rowHeight - 1, { maxWidth: rightX - colNameX })
  doc.line(colScoreX - 2, y + rowHeight + 3, colNameX - 12, y + rowHeight + 3)
  doc.line(colNameX - 2, y + rowHeight + 3, rightX, y + rowHeight + 3)

  y += 42
  doc.setFont("helvetica", "normal")
  doc.setFontSize(11)
  doc.text(`Categoría: ${String(grand?.category_name ?? "-")}`, colLabelX, y)
  y += 72

  if (judges.length) {
    y += 48
    drawSignatureBlocks(doc, judges, y, marginX, rightX, 125)
  }

  doc.save("gran_premio.pdf")
}

function printCurrentView() {
  window.print()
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