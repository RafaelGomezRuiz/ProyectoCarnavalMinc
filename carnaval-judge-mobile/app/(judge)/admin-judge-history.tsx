import { http } from "@/src/api/http"
import { canAccessMobileAdmin } from "@/src/auth/access"
import { useAuth } from "@/src/auth/useAuth"
import { palette, shadowCard } from "@/src/ui/theme"
import { useEffect, useMemo, useState } from "react"
import { Alert, Pressable, RefreshControl, ScrollView, Text, View } from "react-native"

type Judge = { id: number; name: string; email: string; is_president?: boolean }
type Category = { id: number; name: string }
type HistoryRow = {
  troupe_id: number
  troupe_name: string
  parade_number: number
  category_id: number
  category_name: string
  total_score: number
  criteria: { criterion_id: number; criterion_name: string; score: number }[]
}

export default function AdminJudgeHistoryPage() {
  const { user } = useAuth()
  const [loading, setLoading] = useState(false)
  const [busy, setBusy] = useState(false)
  const [judges, setJudges] = useState<Judge[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [selectedJudgeId, setSelectedJudgeId] = useState<number | null>(null)
  const [selectedCategoryId, setSelectedCategoryId] = useState(0)
  const [history, setHistory] = useState<HistoryRow[]>([])
  const [drafts, setDrafts] = useState<Record<number, Record<number, number>>>({})

  const canAccess = canAccessMobileAdmin(user)
  const selectedJudge = useMemo(() => judges.find((j) => j.id === selectedJudgeId) || null, [judges, selectedJudgeId])

  async function loadMeta() {
    const [judgeRes, catRes] = await Promise.all([http.get("/admin/judges"), http.get("/admin/categories")])
    const nextJudges = judgeRes.data || []
    setJudges(nextJudges)
    setCategories((catRes.data || []).map((x: any) => ({ id: Number(x.id), name: String(x.name || "") })))
    if (!selectedJudgeId && nextJudges.length) setSelectedJudgeId(Number(nextJudges[0].id))
  }

  async function loadHistory(judgeId: number, categoryId = selectedCategoryId) {
    setLoading(true)
    try {
      const params = categoryId > 0 ? { category_id: categoryId } : undefined
      const { data } = await http.get(`/admin/judges/${judgeId}/history`, { params })
      const rows: HistoryRow[] = data?.history || []
      setHistory(rows)
      const nextDrafts: Record<number, Record<number, number>> = {}
      rows.forEach((row) => {
        nextDrafts[row.troupe_id] = {}
        row.criteria.forEach((c) => {
          nextDrafts[row.troupe_id][c.criterion_id] = Number(c.score || 1)
        })
      })
      setDrafts(nextDrafts)
    } catch (e: any) {
      Alert.alert("Error", e?.response?.data?.message || "No se pudo cargar historial del jurado.")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!canAccess) return
    ;(async () => {
      await loadMeta()
    })()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canAccess])

  useEffect(() => {
    if (!canAccess || !selectedJudgeId) return
    loadHistory(selectedJudgeId, selectedCategoryId)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canAccess, selectedJudgeId, selectedCategoryId])

  function setCriterionValue(troupeId: number, criterionId: number, next: number) {
    const bounded = Math.max(1, Math.min(10, Math.round(next)))
    setDrafts((prev) => ({
      ...prev,
      [troupeId]: {
        ...(prev[troupeId] || {}),
        [criterionId]: bounded,
      },
    }))
  }

  async function saveRow(row: HistoryRow) {
    if (!selectedJudgeId) return
    const scores = drafts[row.troupe_id] || {}
    setBusy(true)
    try {
      await http.post(`/admin/judges/${selectedJudgeId}/votes/override`, {
        troupe_id: row.troupe_id,
        scores,
      })
      Alert.alert("Actualizado", `Se guardó la evaluación de ${row.troupe_name}.`)
      await loadHistory(selectedJudgeId, selectedCategoryId)
    } catch (e: any) {
      Alert.alert("Error", e?.response?.data?.message || "No se pudo guardar la evaluación.")
    } finally {
      setBusy(false)
    }
  }

  if (!canAccess) {
    return (
      <View style={{ flex: 1, backgroundColor: palette.bg, padding: 18, justifyContent: "center" }}>
        <View style={{ backgroundColor: palette.surface, borderWidth: 1, borderColor: palette.border, borderRadius: 16, padding: 16 }}>
          <Text style={{ color: palette.text, fontWeight: "800", fontSize: 18 }}>Acceso restringido</Text>
          <Text style={{ color: palette.textMuted, marginTop: 8 }}>
            Esta sección está disponible solo para administración/supervisión.
          </Text>
        </View>
      </View>
    )
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: palette.bg }}
      contentContainerStyle={{ padding: 16, paddingBottom: 24, gap: 12 }}
      refreshControl={
        <RefreshControl
          refreshing={loading}
          onRefresh={() => {
            if (selectedJudgeId) loadHistory(selectedJudgeId, selectedCategoryId)
          }}
        />
      }
    >
      <View style={{ backgroundColor: palette.primary, borderRadius: 18, padding: 14, ...shadowCard }}>
        <Text style={{ color: "#BFDBFE", fontSize: 11, fontWeight: "800", letterSpacing: 0.8 }}>CONTROL TOTAL</Text>
        <Text style={{ color: "white", fontSize: 20, fontWeight: "800", marginTop: 2 }}>Historial de jurados</Text>
        <Text style={{ color: "#DBEAFE", marginTop: 6, fontSize: 13 }}>
          Consulta y edita cualquier evaluación por jurado, comparsa y criterio.
        </Text>
      </View>

      <View>
        <Text style={{ color: palette.text, fontWeight: "800", marginBottom: 6 }}>Seleccionar jurado</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={{ flexDirection: "row", gap: 8 }}>
            {judges.map((j) => {
              const active = j.id === selectedJudgeId
              return (
                <Pressable
                  key={j.id}
                  onPress={() => setSelectedJudgeId(j.id)}
                  style={{
                    borderWidth: 1,
                    borderColor: active ? palette.primary : palette.border,
                    backgroundColor: active ? palette.primary : palette.surface,
                    borderRadius: 999,
                    paddingHorizontal: 10,
                    paddingVertical: 7,
                  }}
                >
                  <Text style={{ color: active ? "white" : palette.text, fontWeight: "700", fontSize: 12 }}>
                    {j.name}
                    {j.is_president ? " (P)" : ""}
                  </Text>
                </Pressable>
              )
            })}
          </View>
        </ScrollView>
      </View>

      <View>
        <Text style={{ color: palette.text, fontWeight: "800", marginBottom: 6 }}>Filtrar por categoría</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={{ flexDirection: "row", gap: 8 }}>
            <FilterChip active={selectedCategoryId === 0} label="Todas" onPress={() => setSelectedCategoryId(0)} />
            {categories.map((c) => (
              <FilterChip
                key={c.id}
                active={selectedCategoryId === c.id}
                label={c.name}
                onPress={() => setSelectedCategoryId(c.id)}
              />
            ))}
          </View>
        </ScrollView>
      </View>

      <View style={{ backgroundColor: palette.surface, borderWidth: 1, borderColor: palette.border, borderRadius: 14, padding: 12, ...shadowCard }}>
        <Text style={{ color: palette.text, fontWeight: "800", fontSize: 14 }}>
          {selectedJudge ? `Jurado: ${selectedJudge.name}` : "Sin jurado seleccionado"}
        </Text>
        <Text style={{ color: palette.textMuted, marginTop: 4 }}>{history.length} comparsas con evaluación registrada.</Text>
      </View>

      {history.map((row) => {
        const draft = drafts[row.troupe_id] || {}
        const total = Object.values(draft).reduce((acc, n) => acc + Number(n || 0), 0)

        return (
          <View
            key={`row-${row.troupe_id}`}
            style={{
              backgroundColor: palette.surface,
              borderWidth: 1,
              borderColor: palette.border,
              borderRadius: 14,
              padding: 12,
              ...shadowCard,
            }}
          >
            <Text style={{ color: palette.text, fontWeight: "800" }}>
              #{row.parade_number} {row.troupe_name}
            </Text>
            <Text style={{ color: palette.textMuted, marginTop: 4, fontSize: 12 }}>
              {row.category_name} · Total actual: {row.total_score} · Nuevo total: {total}
            </Text>

            <View style={{ marginTop: 10, gap: 8 }}>
              {row.criteria.map((c) => {
                const value = Number(draft[c.criterion_id] ?? c.score ?? 1)
                return (
                  <View
                    key={`cri-${row.troupe_id}-${c.criterion_id}`}
                    style={{
                      borderWidth: 1,
                      borderColor: palette.border,
                      borderRadius: 10,
                      padding: 8,
                      backgroundColor: "#F9FBFF",
                    }}
                  >
                    <Text style={{ color: palette.text, fontWeight: "700", marginBottom: 6 }}>{c.criterion_name}</Text>
                    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                      <Pressable onPress={() => setCriterionValue(row.troupe_id, c.criterion_id, value - 1)} style={smallBtn()}>
                        <Text style={smallBtnText()}>-</Text>
                      </Pressable>
                      <Text style={{ color: palette.text, fontWeight: "800", fontSize: 16 }}>{value}</Text>
                      <Pressable onPress={() => setCriterionValue(row.troupe_id, c.criterion_id, value + 1)} style={smallBtn()}>
                        <Text style={smallBtnText()}>+</Text>
                      </Pressable>
                    </View>
                  </View>
                )
              })}
            </View>

            <Pressable
              disabled={busy}
              onPress={() => saveRow(row)}
              style={{
                marginTop: 10,
                borderWidth: 1,
                borderColor: "#A7F3D0",
                backgroundColor: "#ECFDF5",
                borderRadius: 10,
                paddingVertical: 10,
                alignItems: "center",
                opacity: busy ? 0.7 : 1,
              }}
            >
              <Text style={{ color: "#047857", fontWeight: "800" }}>{busy ? "Guardando..." : "Guardar cambios"}</Text>
            </Pressable>
          </View>
        )
      })}

      {!loading && history.length === 0 ? (
        <View style={{ backgroundColor: palette.surface, borderWidth: 1, borderColor: palette.border, borderRadius: 14, padding: 12 }}>
          <Text style={{ color: palette.textMuted }}>Este jurado no tiene historial para el filtro actual.</Text>
        </View>
      ) : null}
    </ScrollView>
  )
}

function FilterChip({ active, label, onPress }: { active: boolean; label: string; onPress: () => void }) {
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
      <Text style={{ color: active ? "white" : palette.text, fontWeight: "700", fontSize: 12 }}>{label}</Text>
    </Pressable>
  )
}

function smallBtn() {
  return {
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.surfaceSoft,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
  } as const
}

function smallBtnText() {
  return { color: palette.text, fontWeight: "800", fontSize: 16 } as const
}
