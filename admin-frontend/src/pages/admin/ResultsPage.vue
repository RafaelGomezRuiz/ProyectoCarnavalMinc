<template>
  <div class="space-y-5">
    <div class="panel-surface p-5">
      <div class="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p class="text-xs uppercase tracking-[0.16em] text-slate-500">Reporte institucional</p>
          <h2 class="text-xl font-semibold text-slate-900">Resultados por categoría</h2>
          <p class="mt-1 text-sm text-slate-600">
            Consulta ranking consolidado, detalle por jurado y exportación en PDF.
          </p>
        </div>

        <div class="flex flex-col gap-2 sm:flex-row sm:items-center">
          <select
            v-model.number="categoryId"
            class="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-700 focus:ring-4 focus:ring-blue-100"
          >
            <option :value="0">Todas las categorías</option>
            <option v-for="c in categories.items" :key="c.id" :value="c.id">
              {{ c.name }} {{ c.is_closed ? "(cerrada)" : "(abierta)" }}
            </option>
          </select>

          <select
            v-model="sortOrder"
            class="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-700 focus:ring-4 focus:ring-blue-100"
          >
            <option value="desc">Mayor puntaje primero</option>
            <option value="asc">Menor puntaje primero</option>
          </select>

          <select
            v-model.number="topLimit"
            class="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-700 focus:ring-4 focus:ring-blue-100"
          >
            <option :value="10">Top 10</option>
            <option :value="20">Top 20</option>
            <option :value="0">All</option>
          </select>

          <button
            class="rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white shadow-sm disabled:opacity-50"
            @click="reload"
          >
            Cargar datos
          </button>
          <button
            class="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm disabled:opacity-50"
            :disabled="!ranking.length"
            @click="printCurrentView"
          >
            Imprimir
          </button>
        </div>
      </div>

      <div class="mt-4">
        <p class="mb-2 text-xs uppercase tracking-[0.14em] text-slate-500">Botones de categoría</p>
        <div class="flex flex-wrap gap-2">
          <button
            class="rounded-full border px-3 py-1.5 text-xs font-medium transition"
            :class="categoryId === 0 ? 'border-blue-700 bg-blue-700 text-white' : 'border-slate-300 bg-white text-slate-700 hover:border-slate-400'"
            @click="selectCategory(0)"
          >
            Todas
          </button>
          <button
            v-for="c in categories.items"
            :key="`chip-${c.id}`"
            class="rounded-full border px-3 py-1.5 text-xs font-medium transition"
            :class="categoryId === c.id ? 'border-blue-700 bg-blue-700 text-white' : 'border-slate-300 bg-white text-slate-700 hover:border-slate-400'"
            @click="selectCategory(c.id)"
          >
            {{ c.name }}
          </button>
        </div>
      </div>

      <div class="mt-4 flex flex-wrap items-center gap-3 text-sm">
        <span v-if="activeCategoryName" class="rounded-full bg-blue-100 px-3 py-1 font-medium text-blue-800">
          {{ activeCategoryName }}
        </span>
        <span class="rounded-full bg-slate-100 px-3 py-1 font-medium text-slate-700">
          {{ sortOrder === "desc" ? "Orden: mayor a menor" : "Orden: menor a mayor" }}
        </span>
        <span class="rounded-full bg-slate-100 px-3 py-1 font-medium text-slate-700">
          {{ topLimit > 0 ? `Top ${topLimit}` : "Top: todos" }}
        </span>
        <span
          v-if="st.category && st.category.is_closed !== null"
          class="rounded-full px-3 py-1 font-medium"
          :class="st.category.is_closed ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'"
        >
          {{ st.category.is_closed ? "Categoría cerrada" : "Categoría abierta" }}
        </span>
      </div>
    </div>

    <div v-if="st.loading" class="panel-surface p-4 text-sm text-slate-600">Cargando reporte...</div>
    <div v-if="st.error" class="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{{ st.error }}</div>

    <template v-if="ranking.length">
      <section class="panel-surface p-5">
        <h3 class="text-sm font-semibold text-slate-900">Acciones de reportes</h3>
        <div class="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-6">
          <div class="rounded-xl border border-slate-200 bg-white p-3">
            <p class="text-sm font-medium text-slate-900">Ranking consolidado</p>
            <div class="mt-2 flex gap-2">
              <button class="rounded-lg border border-slate-300 px-3 py-1.5 text-xs" @click="showRankingReport = !showRankingReport">
                {{ showRankingReport ? "Ocultar" : "Ver" }}
              </button>
              <button class="rounded-lg border border-slate-300 px-3 py-1.5 text-xs" @click="exportRankingPDF">Descargar</button>
            </div>
          </div>
          <div class="rounded-xl border border-slate-200 bg-white p-3">
            <p class="text-sm font-medium text-slate-900">Listado de ganadores</p>
            <div class="mt-2 flex gap-2">
              <button class="rounded-lg border border-slate-300 px-3 py-1.5 text-xs" @click="showWinnersReport = !showWinnersReport">
                {{ showWinnersReport ? "Ocultar" : "Ver" }}
              </button>
              <button class="rounded-lg border border-slate-300 px-3 py-1.5 text-xs" @click="exportWinnersListPDF">Descargar</button>
            </div>
          </div>
          <div class="rounded-xl border border-slate-200 bg-white p-3">
            <p class="text-sm font-medium text-slate-900">Categoría y jurado</p>
            <div class="mt-2 flex gap-2">
              <button class="rounded-lg border border-slate-300 px-3 py-1.5 text-xs" @click="showJudgeMatrixReport = !showJudgeMatrixReport">
                {{ showJudgeMatrixReport ? "Ocultar" : "Ver" }}
              </button>
              <button class="rounded-lg border border-slate-300 px-3 py-1.5 text-xs" @click="exportJudgeMatrixPDF">Descargar</button>
            </div>
          </div>
          <div class="rounded-xl border border-slate-200 bg-white p-3">
            <p class="text-sm font-medium text-slate-900">Detalle por jurado</p>
            <div class="mt-2 flex gap-2">
              <button class="rounded-lg border border-slate-300 px-3 py-1.5 text-xs" @click="showPerJudgeReport = !showPerJudgeReport">
                {{ showPerJudgeReport ? "Ocultar" : "Ver" }}
              </button>
              <button class="rounded-lg border border-slate-300 px-3 py-1.5 text-xs" @click="exportPerJudgePDF">Descargar</button>
            </div>
          </div>
          <div class="rounded-xl border border-slate-200 bg-white p-3">
            <p class="text-sm font-medium text-slate-900">Reporte de mascara</p>
            <div class="mt-2 flex gap-2">
              <button class="rounded-lg border border-slate-300 px-3 py-1.5 text-xs" @click="exportMaskReportPDF">Descargar PDF</button>
            </div>
          </div>
          <div class="rounded-xl border border-slate-200 bg-white p-3">
            <p class="text-sm font-medium text-slate-900">Gran Premio</p>
            <div class="mt-2 flex gap-2">
              <button class="rounded-lg border border-slate-300 px-3 py-1.5 text-xs" @click="exportGrandPrizePDF">Descargar PDF</button>
            </div>
          </div>
        </div>
      </section>

      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div class="panel-surface p-4">
          <p class="text-xs uppercase tracking-[0.14em] text-slate-500">Comparsas rankeadas</p>
          <p class="mt-2 text-2xl font-semibold text-slate-900">{{ summary.totalTroupes }}</p>
        </div>
        <div class="panel-surface p-4">
          <p class="text-xs uppercase tracking-[0.14em] text-slate-500">Puntaje líder</p>
          <p class="mt-2 text-2xl font-semibold text-slate-900">{{ summary.topScore }}</p>
        </div>
        <div class="panel-surface p-4">
          <p class="text-xs uppercase tracking-[0.14em] text-slate-500">Promedio ranking</p>
          <p class="mt-2 text-2xl font-semibold text-slate-900">{{ summary.avgScore }}</p>
        </div>
        <div class="panel-surface p-4">
          <p class="text-xs uppercase tracking-[0.14em] text-slate-500">Jurados reportados</p>
          <p class="mt-2 text-2xl font-semibold text-slate-900">{{ perJudge.length }}</p>
        </div>
      </div>

      <div v-if="showRankingReport" class="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <section class="panel-surface p-5 xl:col-span-5">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-xs uppercase tracking-[0.14em] text-slate-500">Podio</p>
              <h3 class="text-lg font-semibold text-slate-900">Primeros lugares</h3>
            </div>
          </div>

          <div class="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3 sm:items-end">
            <div
              v-for="slot in podiumSlots"
              :key="slot.label"
              class="rounded-2xl border p-4 text-center"
              :class="slot.cardClass"
            >
              <p class="text-xs font-semibold uppercase tracking-[0.14em]" :class="slot.textClass">{{ slot.label }}</p>
              <div v-if="slot.item" class="mt-3">
                <p class="text-sm text-slate-500">#{{ displayParadeNumber(slot.item.parade_number) }}</p>
                <p class="mt-1 line-clamp-2 min-h-[2.5rem] text-sm font-semibold text-slate-900">{{ slot.item.troupe_name }}</p>
                <p class="mt-2 text-xl font-bold text-slate-900">{{ slot.item.total_score }}</p>
              </div>
              <p v-else class="mt-3 text-sm text-slate-500">Sin datos</p>
            </div>
          </div>

          <div class="mt-6">
            <p class="text-xs uppercase tracking-[0.14em] text-slate-500">Resumen gráfico</p>
            <div class="mt-3 space-y-3">
              <div v-for="r in topBars" :key="r.troupe_id" class="space-y-1">
                <div class="flex items-center justify-between text-sm">
                  <span class="truncate text-slate-700">{{ r.troupe_name }}</span>
                  <span class="font-semibold text-slate-900">{{ r.total_score }}</span>
                </div>
                <div class="h-2 rounded-full bg-slate-200">
                  <div
                    class="h-2 rounded-full bg-gradient-to-r from-amber-500 to-blue-700"
                    :style="{ width: `${barWidth(r.total_score)}%` }"
                  ></div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section class="table-shell xl:col-span-7">
          <div class="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
            <div>
              <h3 class="font-semibold text-slate-900">Ranking consolidado</h3>
              <p class="text-sm text-slate-600">Suma de puntuaciones registradas por jurados.</p>
            </div>
            <button
              class="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 disabled:opacity-50"
              :disabled="!ranking.length"
              @click="exportRankingPDF"
            >
              Descargar ranking
            </button>
          </div>
          <div class="overflow-auto">
            <table class="w-full text-sm">
              <thead class="bg-slate-100/80 text-left text-slate-700">
                <tr>
                  <th class="p-3">Lugar</th>
                  <th class="p-3">#</th>
                  <th class="p-3">Comparsa</th>
                  <th class="p-3">Categoría</th>
                  <th class="p-3">Total</th>
                  <th class="p-3">Jurados</th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="(r, idx) in ranking"
                  :key="r.troupe_id"
                  class="border-t border-slate-100 hover:bg-slate-50/70"
                >
                  <td class="p-3">
                    <span
                      class="inline-flex min-w-16 items-center justify-center rounded-full px-2.5 py-1 text-xs font-semibold"
                      :class="rankBadgeClass(idx)"
                    >
                      {{ idx + 1 }}
                    </span>
                  </td>
                  <td class="p-3 text-slate-700">{{ displayParadeNumber(r.parade_number) }}</td>
                  <td class="p-3 font-medium text-slate-900">{{ r.troupe_name }}</td>
                  <td class="p-3 text-slate-700">{{ r.category_name || "-" }}</td>
                  <td class="p-3 font-semibold text-slate-900">{{ r.total_score }}</td>
                  <td class="p-3 text-slate-700">{{ r.judges_total }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <section v-if="showRankingReport" class="panel-surface p-5">
        <div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p class="text-xs uppercase tracking-[0.14em] text-slate-500">Visualización ejecutiva</p>
            <h3 class="text-lg font-semibold text-slate-900">Gráfico comparativo de puntuaciones</h3>
          </div>
          <p class="text-xs text-slate-500">Top {{ chartRows.length }} comparsas por puntaje total</p>
        </div>

        <div class="mt-4 overflow-x-auto">
          <div class="min-w-[760px] rounded-2xl border border-slate-200 bg-white p-4">
            <svg :viewBox="`0 0 ${chart.width} ${chart.height}`" class="h-[280px] w-full">
              <defs>
                <linearGradient id="scoreBar" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stop-color="#1d4ed8" />
                  <stop offset="50%" stop-color="#0f766e" />
                  <stop offset="100%" stop-color="#d97706" />
                </linearGradient>
                <linearGradient id="chartBg" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stop-color="#eff6ff" />
                  <stop offset="100%" stop-color="#fffbeb" />
                </linearGradient>
              </defs>

              <rect x="0" y="0" :width="chart.width" :height="chart.height" rx="18" fill="url(#chartBg)" />

              <g v-for="tick in chartTicks" :key="`tick-${tick.value}`">
                <line
                  :x1="chart.plotLeft"
                  :x2="chart.plotRight"
                  :y1="tick.y"
                  :y2="tick.y"
                  stroke="#cbd5e1"
                  stroke-dasharray="4 5"
                  stroke-width="1"
                />
                <text
                  :x="chart.plotLeft - 10"
                  :y="tick.y + 4"
                  text-anchor="end"
                  font-size="11"
                  fill="#64748b"
                >
                  {{ tick.value }}
                </text>
              </g>

              <g>
                <line
                  :x1="chart.plotLeft"
                  :x2="chart.plotLeft"
                  :y1="chart.plotTop"
                  :y2="chart.plotBottom"
                  stroke="#94a3b8"
                  stroke-width="1.2"
                />
                <line
                  :x1="chart.plotLeft"
                  :x2="chart.plotRight"
                  :y1="chart.plotBottom"
                  :y2="chart.plotBottom"
                  stroke="#94a3b8"
                  stroke-width="1.2"
                />
              </g>

              <g v-for="(bar, idx) in chartBars" :key="bar.id">
                <text
                  :x="bar.x + bar.width / 2"
                  :y="chart.plotBottom + 18"
                  text-anchor="middle"
                  font-size="11"
                  fill="#475569"
                >
                  {{ idx + 1 }}
                </text>

                <rect
                  :x="bar.x"
                  :y="bar.y"
                  :width="bar.width"
                  :height="bar.height"
                  rx="10"
                  fill="url(#scoreBar)"
                  opacity="0.95"
                />

                <rect
                  :x="bar.x"
                  :y="bar.y"
                  :width="bar.width"
                  :height="10"
                  rx="10"
                  fill="#ffffff"
                  opacity="0.22"
                />

                <text
                  :x="bar.x + bar.width / 2"
                  :y="bar.y - 8"
                  text-anchor="middle"
                  font-size="12"
                  font-weight="700"
                  fill="#0f172a"
                >
                  {{ bar.score }}
                </text>
              </g>
            </svg>

            <div class="mt-3 grid grid-cols-1 gap-2 md:grid-cols-2">
              <div
                v-for="(row, idx) in chartRows"
                :key="row.troupe_id"
                class="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
              >
                <div class="min-w-0">
                  <div class="font-medium text-slate-900">#{{ idx + 1 }} · {{ row.troupe_name }}</div>
                  <div class="text-xs text-slate-500">Desfile #{{ displayParadeNumber(row.parade_number) }}</div>
                </div>
                <div class="text-right">
                  <div class="font-semibold text-slate-900">{{ row.total_score }}</div>
                  <div class="text-xs text-slate-500">puntos</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section v-if="showWinnersReport" class="panel-surface p-5">
        <div class="flex items-center justify-between gap-3">
          <div>
            <h3 class="font-semibold text-slate-900">Listado de ganadores</h3>
            <p class="text-sm text-slate-600">Vista por categoría con 1er, 2do y 3er lugar.</p>
          </div>
          <div class="flex items-center gap-2">
            <button
              class="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 disabled:opacity-50"
              :disabled="!ranking.length"
              @click="exportWinnersListPDF"
            >
              Descargar listado
            </button>
            <button
              class="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 disabled:opacity-50"
              :disabled="categoryId === 0"
              @click="exportCategoryWinnersPDF"
            >
              Descargar categoría
            </button>
          </div>
        </div>

        <div class="mt-4 overflow-auto">
          <table class="min-w-[760px] w-full text-sm">
            <thead class="bg-slate-100/80 text-left text-slate-700">
              <tr>
                <th class="p-2.5">Categoría</th>
                <th class="p-2.5">1er lugar</th>
                <th class="p-2.5">2do lugar</th>
                <th class="p-2.5">3er lugar</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in winnersPreviewRows" :key="`win-${row.category_name}`" class="border-t border-slate-100">
                <td class="p-2.5 font-medium text-slate-900">{{ row.category_name }}</td>
                <td class="p-2.5 text-slate-700">{{ row.first }}</td>
                <td class="p-2.5 text-slate-700">{{ row.second }}</td>
                <td class="p-2.5 text-slate-700">{{ row.third }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section v-if="showJudgeMatrixReport" class="panel-surface p-5">
        <div class="flex items-center justify-between gap-3">
          <div>
            <h3 class="font-semibold text-slate-900">Reporte por categoría y jurado</h3>
            <p class="text-sm text-slate-600">NUMERO, COMPARSA, columnas por jurado y total.</p>
          </div>
          <button
            class="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 disabled:opacity-50"
            :disabled="!judgeMatrixRows.length"
            @click="exportJudgeMatrixPDF"
          >
            Descargar reporte
          </button>
        </div>

        <div class="mt-4 overflow-auto">
          <table class="min-w-[980px] w-full text-sm">
            <thead class="bg-slate-100/80 text-left text-slate-700">
              <tr>
                <th v-if="categoryId === 0" class="p-2.5">Categoría</th>
                <th class="p-2.5">NUMERO</th>
                <th class="p-2.5">COMPARSA</th>
                <th v-for="j in judgeMatrixHeader" :key="`head-${j}`" class="p-2.5">{{ j }}</th>
                <th class="p-2.5 text-right">TOTAL</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="row in judgeMatrixRows"
                :key="`mx-${row.category_name}-${row.parade_number}-${row.troupe_name}`"
                class="border-t border-slate-100"
              >
                <td v-if="categoryId === 0" class="p-2.5 text-slate-900">{{ row.category_name || "-" }}</td>
                <td class="p-2.5 text-slate-900">{{ displayParadeNumber(row.parade_number) }}</td>
                <td class="p-2.5 font-medium text-slate-900">{{ row.troupe_name }}</td>
                <td
                  v-for="j in row.judge_scores"
                  :key="`mx-${row.troupe_name}-${j.judge_name}`"
                  class="p-2.5 text-slate-700"
                >
                  {{ j.score }}
                </td>
                <td class="p-2.5 text-right font-semibold text-slate-900">{{ row.total_score }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section v-if="showPerJudgeReport" class="panel-surface p-5">
        <div class="flex items-center justify-between gap-3">
          <div>
            <h3 class="font-semibold text-slate-900">Detalle por jurado</h3>
            <p class="text-sm text-slate-600">Transparencia de calificaciones por comparsa y criterio.</p>
          </div>
          <div class="flex items-center gap-2">
            <button
              class="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 disabled:opacity-50"
              :disabled="!perJudge.length"
              @click="exportPerJudgePDF"
            >
              Descargar detalle
            </button>
            <button class="rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-700" @click="toggleAllJudges">
              {{ allExpanded ? "Contraer todo" : "Expandir todo" }}
            </button>
          </div>
        </div>

        <div class="mt-4 space-y-3">
          <div v-for="j in perJudge" :key="j.judge_id" class="rounded-2xl border border-slate-200 bg-white">
            <button
              class="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
              @click="toggleJudge(j.judge_id)"
              type="button"
            >
              <div>
                <p class="font-semibold text-slate-900">{{ j.judge_name }}</p>
                <p class="text-xs text-slate-500">{{ j.rows?.length || 0 }} comparsas calificadas</p>
              </div>
              <span class="text-sm font-medium text-slate-600">{{ isJudgeExpanded(j.judge_id) ? "Ocultar" : "Ver detalle" }}</span>
            </button>

            <div v-if="isJudgeExpanded(j.judge_id)" class="border-t border-slate-100 p-4">
              <div class="overflow-auto">
                <table class="min-w-[760px] w-full text-sm">
                  <thead class="bg-slate-100/80 text-left text-slate-700">
                    <tr>
                      <th class="p-2.5">Comparsa</th>
                      <th class="p-2.5">Categoría</th>
                      <th class="p-2.5">Total</th>
                      <th class="p-2.5">Detalle</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="row in j.rows" :key="row.troupe_id" class="border-t border-slate-100 align-top">
                      <td class="p-2.5 font-medium text-slate-900">{{ row.troupe_name }}</td>
                      <td class="p-2.5 text-slate-700">{{ row.category_name || "-" }}</td>
                      <td class="p-2.5 font-semibold text-slate-900">{{ row.total }}</td>
                      <td class="p-2.5">
                        <div class="flex flex-wrap gap-1.5">
                          <span
                            v-for="c in row.by_criterion"
                            :key="c.criterion_id"
                            class="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs"
                          >
                            <span class="text-slate-600">{{ c.criterion_name }}</span>
                            <b class="text-slate-900">{{ c.score }}</b>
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

    <div v-if="!st.loading && !ranking.length && !st.error" class="panel-surface p-5 text-sm text-slate-600">
      No hay resultados para la selección actual.
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from "vue"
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
    category_name: String(row.category_name || ""),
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
    { label: "2do lugar", item: second, cardClass: "border-slate-200 bg-slate-50", textClass: "text-slate-600" },
    { label: "1er lugar", item: first, cardClass: "border-amber-200 bg-amber-50", textClass: "text-amber-700" },
    { label: "3er lugar", item: third, cardClass: "border-orange-200 bg-orange-50", textClass: "text-orange-700" },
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
  return "bg-slate-100 text-slate-700"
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
  const gap = 10
  const barWidth = Math.max(22, (plotWidth - gap * (rows.length - 1)) / rows.length)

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
      // Fallback para instancias viejas del store durante HMR.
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
  doc.text("Reporte de Premiacion Carnaval", 40, 40)
  doc.setFontSize(10)
  doc.text(`Generado: ${generatedAt}`, 40, 58)
  doc.text(`Filtro: ${filterSummary.value}`, 40, 72)

  const grouped = new Map<string, any[]>()
  rows.forEach((r: any) => {
    const categoryName = String(r.category_name || "Sin categoria")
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
    head: [["Categoria", "Premio", "Comparsa", "Puntaje"]],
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
    head: [["Reconocimiento", "Comparsa", "Categoria", "Puntaje"]],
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
    doc.text("Calificacion", colScoreX, y + 4)
    doc.text("Nombre de la Comparsa", colNameX, y + 4)
    y += 18
  }
  drawTableHeader()

  const grouped = new Map<string, any[]>()
  rows.forEach((r: any) => {
    const categoryName = String(r.category_name || "Sin categoria")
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

  const categoryName = selectedCategory.value?.name || st.category?.name || "Sin categoria"
  const orderedRows = rows
    .slice()
    .sort((a: any, b: any) => Number(b.total_score || 0) - Number(a.total_score || 0))
  const top = orderedRows.slice(0, 3)

  const doc = new jsPDF({ unit: "pt", format: "a4" })
  const pageWidth = doc.internal.pageSize.getWidth()
  const pageHeight = doc.internal.pageSize.getHeight()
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
  doc.text("Ranking consolidado", 40, 40)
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
    head: [["Lugar", "NUMERO", "COMPARSA", "CATEGORIA", "TOTAL", "JURADOS"]],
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
          if (!map.has(key)) map.set(key, { categoryId: row.category_id, categoryName: row.category_name || "Sin categoria", rows: [] as any[] })
          map.get(key)!.rows.push(row)
          return map
        }, new Map<string, { categoryId: number; categoryName: string; rows: any[] }>()).values()
      )
    : [{ categoryId: categoryId.value, categoryName: activeCategoryName.value || "Sin categoria", rows: allJudgeMatrixRows }]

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
    doc.text("Reporte por categoria y jurado", 40, 40)
    doc.setFontSize(10)
    doc.text(`Generado: ${generatedAt}`, 40, 58)
    doc.text(`Categoria: ${categoryName}`, 40, 72)

    const head = ["NUMERO", "COMPARSA", ...judgeNames, "TOTAL"]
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
    head: [["JURADO", "CATEGORIA", "NUMERO", "COMPARSA", "TOTAL", "DETALLE"]],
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
  doc.text("LISTA DE GANADORES DE MASCARA", pageWidth / 2, y, { align: "center" })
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
  doc.text("Mascara", colMaskX, y + 4)
  y += 18

  const winners = [
    ["1er Lugar", "Santiago", "Un Caballo Lechon en Heno"],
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
    "Ana Maria Henriquez",
    "Awilda Reyes",
    "Edis Sanchez",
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
  doc.text(`Categoria: ${String(grand?.category_name ?? "-")}`, colLabelX, y)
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
