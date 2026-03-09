import { http } from "@/src/api/http"
import { canAccessMobileAdmin, canAccessMobileReports } from "@/src/auth/access"
import { useAuth } from "@/src/auth/useAuth"
import { palette, shadowCard } from "@/src/ui/theme"
import * as Print from "expo-print"
import * as Sharing from "expo-sharing"
import { useEffect, useMemo, useState } from "react"
import { Alert, Pressable, RefreshControl, ScrollView, Text, View } from "react-native"

type Category = { id: number; name: string; is_closed: boolean }
type RankingRow = {
  troupe_id: number
  troupe_name: string
  parade_number: number
  category_name?: string
  total_score: number
  judges_total: number
}
type PerJudge = {
  judge_id: number
  judge_name: string
  rows: {
    troupe_id: number
    troupe_name: string
    category_name?: string
    total: number
  }[]
}

export default function AdminReportsPage() {
  const { user } = useAuth()
  const [loading, setLoading] = useState(false)
  const [categoryId, setCategoryId] = useState(0)
  const [categories, setCategories] = useState<Category[]>([])
  const [ranking, setRanking] = useState<RankingRow[]>([])
  const [perJudge, setPerJudge] = useState<PerJudge[]>([])

  const isAdminAccess = canAccessMobileAdmin(user)
  const canAccess = canAccessMobileReports(user)
  const judgeColumns = useMemo(
    () =>
      perJudge
        .map((j) => ({ judge_id: Number(j.judge_id), judge_name: String(j.judge_name || `Jurado ${j.judge_id}`) }))
        .sort((a, b) => a.judge_name.localeCompare(b.judge_name)),
    [perJudge]
  )

  const matrixRows = useMemo(() => {
    const scoreMap = new Map<string, number>()
    perJudge.forEach((j) => {
      ;(j.rows || []).forEach((row) => {
        scoreMap.set(`${Number(row.troupe_id)}__${Number(j.judge_id)}`, Number(row.total || 0))
      })
    })
    return ranking.map((r) => ({
      parade_number: r.parade_number,
      troupe_name: r.troupe_name,
      category_name: r.category_name || "",
      total_score: Number(r.total_score || 0),
      judge_scores: judgeColumns.map((j) => Number(scoreMap.get(`${Number(r.troupe_id)}__${j.judge_id}`) || 0)),
    }))
  }, [judgeColumns, perJudge, ranking])

  async function loadCategories() {
    const { data } = await http.get(isAdminAccess ? "/admin/categories" : "/judge/reports/categories")
    setCategories(data || [])
  }

  async function loadResults(nextCategoryId = categoryId) {
    setLoading(true)
    try {
      const endpoint = isAdminAccess
        ? nextCategoryId === 0
          ? "/admin/results"
          : `/admin/categories/${nextCategoryId}/results`
        : nextCategoryId === 0
          ? "/judge/reports/results"
          : `/judge/reports/categories/${nextCategoryId}/results`
      const { data } = await http.get(endpoint)
      setRanking(data?.ranking || [])
      setPerJudge(data?.per_judge || [])
    } catch (e: any) {
      Alert.alert("Error", e?.response?.data?.message || "No se pudo cargar resultados.")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!canAccess) return
    ;(async () => {
      try {
        await loadCategories()
        await loadResults(0)
      } catch {}
    })()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canAccess])

  async function selectCategory(nextId: number) {
    setCategoryId(nextId)
    await loadResults(nextId)
  }

  async function downloadRankingPDF() {
    if (!ranking.length) return
    const title = "Ranking por categoria"
    const bodyRows = ranking
      .map(
        (r, i) =>
          `<tr><td>${i + 1}</td><td>${r.parade_number}</td><td>${escapeHtml(r.troupe_name)}</td><td>${escapeHtml(r.category_name || "-")}</td><td>${r.total_score}</td><td>${r.judges_total}</td></tr>`
      )
      .join("")
    const html = reportHtml(
      title,
      `<table><thead><tr><th>Lugar</th><th>Numero</th><th>Comparsa</th><th>Categoria</th><th>Total</th><th>Jurados</th></tr></thead><tbody>${bodyRows}</tbody></table>`
    )
    await exportPdf(html)
  }

  async function downloadJudgeMatrixPDF() {
    if (!matrixRows.length) return
    const headers = [
      ...(categoryId === 0 ? ["Categoria"] : []),
      "NUMERO",
      "COMPARSA",
      ...judgeColumns.map((j) => j.judge_name),
      "TOTAL",
    ]
    const headHtml = headers.map((h) => `<th>${escapeHtml(h)}</th>`).join("")
    const rowsHtml = matrixRows
      .map((row) => {
        const baseCols = [
          ...(categoryId === 0 ? [`<td>${escapeHtml(row.category_name || "-")}</td>`] : []),
          `<td>${row.parade_number}</td>`,
          `<td>${escapeHtml(row.troupe_name)}</td>`,
          ...row.judge_scores.map((score) => `<td>${score}</td>`),
          `<td>${row.total_score}</td>`,
        ].join("")
        return `<tr>${baseCols}</tr>`
      })
      .join("")
    const html = reportHtml(
      "Reporte por categoria y jurado",
      `<table><thead><tr>${headHtml}</tr></thead><tbody>${rowsHtml}</tbody></table>`
    )
    await exportPdf(html)
  }

  async function exportPdf(html: string) {
    try {
      const file = await Print.printToFileAsync({ html })
      const canShare = await Sharing.isAvailableAsync()
      if (!canShare) {
        Alert.alert("PDF generado", `Archivo creado en: ${file.uri}`)
        return
      }
      await Sharing.shareAsync(file.uri, {
        mimeType: "application/pdf",
        dialogTitle: "Descargar o compartir reporte PDF",
      })
    } catch (e: any) {
      Alert.alert("Error", e?.message || "No se pudo generar el PDF.")
    }
  }

  if (!canAccess) {
    return (
      <View style={{ flex: 1, backgroundColor: palette.bg, padding: 18, justifyContent: "center" }}>
        <View style={{ backgroundColor: palette.surface, borderWidth: 1, borderColor: palette.border, borderRadius: 16, padding: 16 }}>
          <Text style={{ color: palette.text, fontWeight: "800", fontSize: 18 }}>Acceso restringido</Text>
          <Text style={{ color: palette.textMuted, marginTop: 8 }}>
            Esta sección está disponible para administración y presidencia del jurado.
          </Text>
        </View>
      </View>
    )
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: palette.bg }}
      contentContainerStyle={{ padding: 16, paddingBottom: 24, gap: 12 }}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={() => loadResults(categoryId)} />}
    >
      <View style={{ backgroundColor: palette.primary, borderRadius: 18, padding: 14, ...shadowCard }}>
        <Text style={{ color: "#BFDBFE", fontSize: 11, fontWeight: "800", letterSpacing: 0.8 }}>RESULTADOS</Text>
        <Text style={{ color: "white", fontSize: 20, fontWeight: "800", marginTop: 2 }}>Reportes institucionales</Text>
      </View>

      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        <Chip active={categoryId === 0} onPress={() => selectCategory(0)} label="Todas" />
        {categories.map((c) => (
          <Chip key={c.id} active={categoryId === c.id} onPress={() => selectCategory(c.id)} label={c.name} />
        ))}
      </View>

      <View style={{ backgroundColor: palette.surface, borderRadius: 16, borderWidth: 1, borderColor: palette.border, padding: 12, ...shadowCard }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <Text style={{ color: palette.text, fontWeight: "800", fontSize: 15 }}>1) Ranking por categoría</Text>
          <Pressable onPress={downloadRankingPDF} style={btnSoft()}>
            <Text style={btnText()}>Descargar PDF</Text>
          </Pressable>
        </View>
        {ranking.slice(0, 20).map((r, i) => (
          <View key={`${r.troupe_id}-${i}`} style={rowStyle()}>
            <Text style={{ color: palette.text, fontWeight: "700", width: 26 }}>{i + 1}</Text>
            <Text style={{ color: palette.textMuted, width: 40 }}>{r.parade_number}</Text>
            <Text style={{ color: palette.text, flex: 1 }}>{r.troupe_name}</Text>
            <Text style={{ color: palette.text, fontWeight: "800" }}>{r.total_score}</Text>
          </View>
        ))}
        {!loading && ranking.length === 0 ? <Text style={{ color: palette.textMuted }}>Sin datos.</Text> : null}
      </View>

      <View style={{ backgroundColor: palette.surface, borderRadius: 16, borderWidth: 1, borderColor: palette.border, padding: 12, ...shadowCard }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <Text style={{ color: palette.text, fontWeight: "800", fontSize: 15 }}>2) Reporte categoría y jurado</Text>
          <Pressable onPress={downloadJudgeMatrixPDF} style={btnSoft()}>
            <Text style={btnText()}>Descargar PDF</Text>
          </Pressable>
        </View>
        <Text style={{ color: palette.textMuted, marginTop: 5, marginBottom: 8, fontSize: 12 }}>
          NUMERO | COMPARSA | jurados | TOTAL
        </Text>
        {matrixRows.slice(0, 25).map((row, idx) => (
          <View key={`${row.troupe_name}-${idx}`} style={{ borderWidth: 1, borderColor: palette.border, borderRadius: 10, padding: 8, marginBottom: 6 }}>
            <Text style={{ color: palette.text, fontWeight: "700" }}>
              #{row.parade_number} {row.troupe_name} - Total {row.total_score}
            </Text>
            {categoryId === 0 ? <Text style={{ color: palette.textMuted, fontSize: 12 }}>Categoría: {row.category_name || "-"}</Text> : null}
            <Text style={{ color: palette.textMuted, fontSize: 12, marginTop: 4 }}>
              {judgeColumns.map((j, i) => `${j.judge_name}: ${row.judge_scores[i] ?? 0}`).join(" | ")}
            </Text>
          </View>
        ))}
        {!loading && matrixRows.length === 0 ? <Text style={{ color: palette.textMuted }}>Sin datos.</Text> : null}
      </View>

      <View style={{ backgroundColor: palette.surface, borderRadius: 16, borderWidth: 1, borderColor: palette.border, padding: 12, ...shadowCard }}>
        <Text style={{ color: palette.text, fontWeight: "800", fontSize: 15 }}>3) Descarga PDF institucional</Text>
        <Text style={{ color: palette.textMuted, marginTop: 6 }}>
          Use los botones de cada bloque para exportar en PDF y compartir o guardar el reporte.
        </Text>
      </View>
    </ScrollView>
  )
}

function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={{
        borderWidth: 1,
        borderColor: active ? palette.primary : palette.border,
        backgroundColor: active ? palette.primary : palette.surface,
        borderRadius: 999,
        paddingHorizontal: 10,
        paddingVertical: 7,
      }}
    >
      <Text style={{ color: active ? "white" : palette.text, fontSize: 12, fontWeight: "700" }}>{label}</Text>
    </Pressable>
  )
}

function btnSoft() {
  return {
    backgroundColor: palette.primarySoft,
    borderWidth: 1,
    borderColor: "#B6CBF2",
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
  } as const
}

function btnText() {
  return { color: palette.primary, fontWeight: "800", fontSize: 12 } as const
}

function rowStyle() {
  return {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderBottomWidth: 1,
    borderBottomColor: palette.border,
    paddingVertical: 8,
  } as const
}

function reportHtml(title: string, tableHtml: string) {
  return `<!doctype html>
  <html>
    <head>
      <meta charset="utf-8" />
      <style>
        body { font-family: Arial, sans-serif; padding: 20px; color: #111827; }
        h1 { font-size: 20px; margin: 0 0 4px 0; color: #0D2E67; }
        p { font-size: 11px; color: #6B7280; margin: 0 0 12px 0; }
        table { border-collapse: collapse; width: 100%; font-size: 10px; }
        th, td { border: 1px solid #D1D5DB; padding: 6px; text-align: left; vertical-align: top; }
        th { background: #E5ECFB; color: #0D2E67; }
      </style>
    </head>
    <body>
      <h1>${escapeHtml(title)}</h1>
      <p>Generado: ${new Date().toLocaleString()}</p>
      ${tableHtml}
    </body>
  </html>`
}

function escapeHtml(value: string) {
  return String(value || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;")
}
