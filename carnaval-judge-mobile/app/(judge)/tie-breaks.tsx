import { http } from "@/src/api/http"
import { useAuth } from "@/src/auth/useAuth"
import { palette, shadowCard } from "@/src/ui/theme"
import { useCallback, useEffect, useMemo, useState } from "react"
import { ActivityIndicator, Alert, Pressable, ScrollView, Text, View } from "react-native"

type TieTroupe = {
  troupe_id: number
  troupe_name: string
  parade_number: number
  category_id: number | null
  category_name: string | null
  total_score: number
  president_total: number
}

type TieGroup = {
  scope: "category" | "global"
  category_id: number | null
  score: number
  winner_troupe_id: number | null
  troupes: TieTroupe[]
}

type CategoryTie = {
  category_id: number
  category_name: string
  ties: TieGroup[]
}

export default function TieBreaksPage() {
  const { user } = useAuth()
  const [loading, setLoading] = useState(true)
  const [savingKey, setSavingKey] = useState<string | null>(null)
  const [categoryTies, setCategoryTies] = useState<CategoryTie[]>([])
  const [globalTies, setGlobalTies] = useState<TieGroup[]>([])
  const [enabled, setEnabled] = useState(false)
  const [blockedMessage, setBlockedMessage] = useState("")

  const isPresident = !!user?.is_president

  const hasTies = useMemo(() => {
    if (categoryTies.some((x) => x.ties.length > 0)) return true
    return globalTies.length > 0
  }, [categoryTies, globalTies])

  const load = useCallback(async () => {
    if (!isPresident) {
      setLoading(false)
      return
    }

    setLoading(true)
    try {
      const { data } = await http.get("/judge/president/tie-breaks")
      setEnabled(!!data?.enabled)
      setBlockedMessage(data?.message || "")
      setCategoryTies(data?.category_ties || [])
      setGlobalTies(data?.global_ties || [])
    } catch (e: any) {
      Alert.alert("Error", e?.response?.data?.message || "No se pudieron cargar los empates")
    } finally {
      setLoading(false)
    }
  }, [isPresident])

  useEffect(() => {
    load()
  }, [load])

  async function resolveTie(tie: TieGroup, troupeId: number) {
    const key = `${tie.scope}-${tie.category_id ?? "global"}-${tie.score}`
    setSavingKey(key)
    try {
      await http.post("/judge/president/tie-breaks/resolve", {
        scope: tie.scope,
        category_id: tie.category_id,
        score: tie.score,
        winner_troupe_id: troupeId,
      })
      await load()
    } catch (e: any) {
      Alert.alert("Error", e?.response?.data?.message || "No se pudo guardar el desempate")
    } finally {
      setSavingKey(null)
    }
  }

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
      <View
        style={{
          backgroundColor: palette.primary,
          borderRadius: 18,
          padding: 14,
          ...shadowCard,
        }}
      >
        <Text style={{ color: "#BFDBFE", fontSize: 11, fontWeight: "800", letterSpacing: 0.8 }}>PRESIDENCIA</Text>
        <Text style={{ color: "white", fontSize: 20, fontWeight: "800", marginTop: 2 }}>Gestion de empates</Text>
        <Text style={{ color: "#DBEAFE", marginTop: 8, fontSize: 13 }}>
          Los votos del presidente no se suman al ranking general; se usan para decidir empates.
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
        <Text style={{ color: palette.text, fontWeight: "700" }}>Refrescar empates</Text>
      </Pressable>

      {loading ? (
        <View style={{ padding: 16, alignItems: "center" }}>
          <ActivityIndicator color={palette.primary} />
          <Text style={{ color: palette.textMuted, marginTop: 8 }}>Cargando empates...</Text>
        </View>
      ) : !enabled ? (
        <View style={{ backgroundColor: palette.surface, borderRadius: 12, borderWidth: 1, borderColor: palette.border, padding: 14 }}>
          <Text style={{ color: palette.text, fontWeight: "700" }}>Desempate no habilitado</Text>
          <Text style={{ color: palette.textMuted, marginTop: 6 }}>
            {blockedMessage || "Debes cerrar todas las categorías para habilitar esta sección."}
          </Text>
        </View>
      ) : !hasTies ? (
        <View style={{ backgroundColor: palette.surface, borderRadius: 12, borderWidth: 1, borderColor: palette.border, padding: 14 }}>
          <Text style={{ color: palette.textMuted }}>No hay empates pendientes.</Text>
        </View>
      ) : (
        <>
          {categoryTies.map((cat) => (
            <View key={cat.category_id} style={{ gap: 8 }}>
              <Text style={{ color: palette.text, fontWeight: "800", fontSize: 15 }}>{cat.category_name}</Text>
              {cat.ties.map((tie) => {
                const key = `${tie.scope}-${tie.category_id ?? "global"}-${tie.score}`
                const saving = savingKey === key
                return (
                  <View
                    key={key}
                    style={{
                      borderWidth: 1,
                      borderColor: palette.border,
                      backgroundColor: palette.surface,
                      borderRadius: 16,
                      padding: 12,
                      ...shadowCard,
                    }}
                  >
                    <Text style={{ color: palette.textMuted, fontSize: 12, fontWeight: "700" }}>
                      EMPATE EN {tie.score} PUNTOS
                    </Text>
                    <View style={{ marginTop: 8, gap: 8 }}>
                      {tie.troupes.map((troupe) => {
                        const active = tie.winner_troupe_id === troupe.troupe_id
                        return (
                          <Pressable
                            key={troupe.troupe_id}
                            onPress={() => resolveTie(tie, troupe.troupe_id)}
                            disabled={saving}
                            style={{
                              borderWidth: 1,
                              borderColor: active ? palette.primary : palette.border,
                              backgroundColor: active ? palette.primarySoft : palette.surfaceSoft,
                              borderRadius: 12,
                              padding: 10,
                              opacity: saving ? 0.7 : 1,
                            }}
                          >
                            <Text style={{ color: palette.text, fontWeight: "700" }}>
                              #{troupe.parade_number} - {troupe.troupe_name}
                            </Text>
                            <Text style={{ color: palette.textMuted, marginTop: 4, fontSize: 12 }}>
                              Voto presidente: {troupe.president_total}
                            </Text>
                          </Pressable>
                        )
                      })}
                    </View>
                  </View>
                )
              })}
            </View>
          ))}

          {globalTies.length ? (
            <View style={{ gap: 8 }}>
              <Text style={{ color: palette.text, fontWeight: "800", fontSize: 15 }}>Gran ganador / lista de ganadores</Text>
              {globalTies.map((tie) => {
                const key = `${tie.scope}-${tie.category_id ?? "global"}-${tie.score}`
                const saving = savingKey === key
                return (
                  <View
                    key={key}
                    style={{
                      borderWidth: 1,
                      borderColor: palette.border,
                      backgroundColor: palette.surface,
                      borderRadius: 16,
                      padding: 12,
                      ...shadowCard,
                    }}
                  >
                    <Text style={{ color: palette.textMuted, fontSize: 12, fontWeight: "700" }}>
                      EMPATE GLOBAL EN {tie.score} PUNTOS
                    </Text>
                    <View style={{ marginTop: 8, gap: 8 }}>
                      {tie.troupes.map((troupe) => {
                        const active = tie.winner_troupe_id === troupe.troupe_id
                        return (
                          <Pressable
                            key={troupe.troupe_id}
                            onPress={() => resolveTie(tie, troupe.troupe_id)}
                            disabled={saving}
                            style={{
                              borderWidth: 1,
                              borderColor: active ? palette.primary : palette.border,
                              backgroundColor: active ? palette.primarySoft : palette.surfaceSoft,
                              borderRadius: 12,
                              padding: 10,
                              opacity: saving ? 0.7 : 1,
                            }}
                          >
                            <Text style={{ color: palette.text, fontWeight: "700" }}>
                              #{troupe.parade_number} - {troupe.troupe_name}
                            </Text>
                            <Text style={{ color: palette.textMuted, marginTop: 4, fontSize: 12 }}>
                              Categoria: {troupe.category_name || "-"} | Voto presidente: {troupe.president_total}
                            </Text>
                          </Pressable>
                        )
                      })}
                    </View>
                  </View>
                )
              })}
            </View>
          ) : null}
        </>
      )}
    </ScrollView>
  )
}
