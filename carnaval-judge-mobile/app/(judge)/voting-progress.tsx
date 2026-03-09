import { http } from "@/src/api/http"
import { useAuth } from "@/src/auth/useAuth"
import { palette, shadowCard } from "@/src/ui/theme"
import { useCallback, useEffect, useState } from "react"
import { ActivityIndicator, Alert, Pressable, ScrollView, Text, View } from "react-native"

type JudgeProgress = {
  judge_id: number
  judge_name: string
  judge_email: string
  is_president: boolean
  assigned_troupes: number
  voted_troupes: number
  pending_troupes: number
}

type TroupeStatus = {
  troupe_id: number
  troupe_name: string
  parade_number: number
  voted_judge_ids: number[]
  missing_judge_ids: number[]
}

type CategoryProgress = {
  category_id: number
  category_name: string
  is_closed: boolean
  expected_pairs: number
  actual_pairs: number
  pending_pairs: number
  judges: JudgeProgress[]
  troupes: TroupeStatus[]
}

export default function VotingProgressPage() {
  const { user } = useAuth()
  const [loading, setLoading] = useState(true)
  const [categories, setCategories] = useState<CategoryProgress[]>([])

  const isPresident = !!user?.is_president

  const load = useCallback(async () => {
    if (!isPresident) {
      setLoading(false)
      return
    }

    setLoading(true)
    try {
      const { data } = await http.get("/judge/president/voting-progress")
      setCategories(data?.categories || [])
    } catch (e: any) {
      Alert.alert("Error", e?.response?.data?.message || "No se pudo cargar el historial global")
    } finally {
      setLoading(false)
    }
  }, [isPresident])

  useEffect(() => {
    load()
  }, [load])

  if (!isPresident) {
    return (
      <View style={{ flex: 1, backgroundColor: palette.bg, padding: 16, justifyContent: "center" }}>
        <Text style={{ color: palette.text, textAlign: "center", fontWeight: "700" }}>
          Esta vista solo esta disponible para presidencia del jurado.
        </Text>
      </View>
    )
  }

  return (
    <ScrollView style={{ flex: 1, backgroundColor: palette.bg }} contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 24 }}>
      <View style={{ backgroundColor: palette.primary, borderRadius: 18, padding: 14, ...shadowCard }}>
        <Text style={{ color: "#BFDBFE", fontSize: 11, fontWeight: "800", letterSpacing: 0.8 }}>PRESIDENCIA</Text>
        <Text style={{ color: "white", fontSize: 20, fontWeight: "800", marginTop: 2 }}>Historial global de jurados</Text>
        <Text style={{ color: "#DBEAFE", marginTop: 8, fontSize: 13 }}>
          Revise qué comparsas faltan por votar en cada categoría.
        </Text>
      </View>

      <Pressable
        onPress={load}
        style={{
          backgroundColor: palette.surface,
          borderRadius: 12,
          borderWidth: 1,
          borderColor: palette.border,
          padding: 10,
          alignItems: "center",
          ...shadowCard,
        }}
      >
        <Text style={{ color: palette.text, fontWeight: "700" }}>Refrescar estado</Text>
      </Pressable>

      {loading ? (
        <View style={{ padding: 16, alignItems: "center" }}>
          <ActivityIndicator color={palette.primary} />
          <Text style={{ color: palette.textMuted, marginTop: 8 }}>Cargando progreso...</Text>
        </View>
      ) : categories.length === 0 ? (
        <View style={{ backgroundColor: palette.surface, borderRadius: 12, borderWidth: 1, borderColor: palette.border, padding: 14 }}>
          <Text style={{ color: palette.textMuted }}>Sin categorías para mostrar.</Text>
        </View>
      ) : (
        categories.map((cat) => (
          <View key={cat.category_id} style={{ borderWidth: 1, borderColor: palette.border, borderRadius: 16, backgroundColor: palette.surface, padding: 12, gap: 8, ...shadowCard }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <Text style={{ color: palette.text, fontWeight: "800", fontSize: 15 }}>{cat.category_name}</Text>
              <View style={{ borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4, backgroundColor: cat.is_closed ? "#DCFCE7" : "#FEF3C7" }}>
                <Text style={{ color: cat.is_closed ? palette.success : palette.warning, fontWeight: "700", fontSize: 12 }}>
                  {cat.is_closed ? "Cerrada" : "Abierta"}
                </Text>
              </View>
            </View>

            <Text style={{ color: palette.textMuted, fontSize: 12 }}>
              Completado: {cat.actual_pairs}/{cat.expected_pairs} | Pendientes: {cat.pending_pairs}
            </Text>

            <View style={{ gap: 6 }}>
              {cat.judges.map((j) => (
                <Text key={j.judge_id} style={{ color: palette.text, fontSize: 12 }}>
                  {j.is_president ? "[Presidente] " : ""}
                  {j.judge_name}: {j.voted_troupes}/{j.assigned_troupes} (pendientes: {j.pending_troupes})
                </Text>
              ))}
            </View>

            <View style={{ height: 1, backgroundColor: palette.border, marginVertical: 2 }} />

            <View style={{ gap: 6 }}>
              {cat.troupes.map((t) => (
                <View key={t.troupe_id} style={{ borderWidth: 1, borderColor: palette.border, borderRadius: 10, padding: 8, backgroundColor: palette.surfaceSoft }}>
                  <Text style={{ color: palette.text, fontWeight: "700", fontSize: 13 }}>
                    #{t.parade_number} - {t.troupe_name}
                  </Text>
                  <Text style={{ color: palette.textMuted, fontSize: 12, marginTop: 2 }}>
                    Jurados pendientes: {(() => {
                      if (t.missing_judge_ids.length === 0) return "Ninguno"
                      const names = t.missing_judge_ids.map((id) => {
                        const found = cat.judges.find((j) => j.judge_id === id)
                        return found ? found.judge_name : String(id)
                      })
                      return names.join(", ")
                    })()}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        ))
      )}
    </ScrollView>
  )
}
