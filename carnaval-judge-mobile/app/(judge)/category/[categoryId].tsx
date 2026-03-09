import { http } from "@/src/api/http"
import { PresidentBanner } from "@/components/president-banner"
import { getCachedJSON, setCachedJSON } from "@/src/offline/cache"
import { getLocalHistoryByCategory } from "@/src/offline/local-votes"
import { palette, shadowCard } from "@/src/ui/theme"
import { useLocalSearchParams, useRouter } from "expo-router"
import { useEffect, useMemo, useState } from "react"
import { Alert, FlatList, Pressable, RefreshControl, Text, TextInput, View } from "react-native"

export default function CategoryTroupes() {
  const router = useRouter()
  const { categoryId } = useLocalSearchParams<{ categoryId: string }>()
  const catId = Number(categoryId)

  const [items, setItems] = useState<any[]>([])
  const [voted, setVoted] = useState<Set<number>>(new Set())
  const [history, setHistory] = useState<any[]>([])
  const [showHistory, setShowHistory] = useState(false)
  const [loading, setLoading] = useState(false)
  const [q, setQ] = useState("")
  const troupeCacheKey = `offline_category_${catId}_troupes_v1`
  const historyCacheKey = `offline_category_${catId}_history_v1`

  function mergeServerAndLocalHistory(serverHistory: any[], localHistory: any[]) {
    const map = new Map<number, any>()
    ;(serverHistory || []).forEach((h: any) => map.set(Number(h.troupe_id), h))
    ;(localHistory || []).forEach((h: any) => {
      map.set(Number(h.troupe_id), {
        ...map.get(Number(h.troupe_id)),
        troupe_id: h.troupe_id,
        total_score: h.total_score,
        updated_at: h.updated_at,
        criteria: Object.entries(h.scores || {}).map(([criterion_id, score]) => ({
          criterion_id: Number(criterion_id),
          criterion_name: `Criterio ${criterion_id}`,
          score: Number(score),
        })),
      })
    })
    return Array.from(map.values()).sort((a: any, b: any) => {
      const da = new Date(a?.updated_at || 0).getTime()
      const db = new Date(b?.updated_at || 0).getTime()
      return db - da
    })
  }

  async function load() {
    setLoading(true)
    try {
      const [tr, hist, localHist] = await Promise.all([
        http.get(`/judge/categories/${catId}/troupes`),
        http.get(`/judge/categories/${catId}/history`),
        getLocalHistoryByCategory(catId),
      ])
      const mergedHistory = mergeServerAndLocalHistory(hist.data?.history || [], localHist)
      setItems(tr.data)
      setVoted(new Set(mergedHistory.map((x: any) => Number(x?.troupe_id))))
      setHistory(mergedHistory)
      await Promise.all([
        setCachedJSON(troupeCacheKey, tr.data || []),
        setCachedJSON(historyCacheKey, {
          voted_troupe_ids: mergedHistory.map((x: any) => Number(x?.troupe_id)),
          history: mergedHistory,
        }),
      ])
    } catch (e: any) {
      const status = Number(e?.response?.status || 0)
      if (status === 403) {
        setItems([])
        setVoted(new Set())
        setHistory([])
        return
      }
      const [cachedTroupes, cachedHistory, localHist] = await Promise.all([
        getCachedJSON<any[]>(troupeCacheKey),
        getCachedJSON<any>(historyCacheKey),
        getLocalHistoryByCategory(catId),
      ])
      const mergedHistory = mergeServerAndLocalHistory(cachedHistory?.history || [], localHist)
      if (cachedTroupes?.length || mergedHistory.length) {
        setItems(cachedTroupes || [])
        setVoted(new Set(mergedHistory.map((x: any) => Number(x?.troupe_id))))
        setHistory(mergedHistory)
        Alert.alert("Sin internet", "Se cargaron comparsas e historial guardados localmente.")
      } else {
        Alert.alert("Error", e?.response?.data?.message || "No se pudo cargar")
      }
    } finally {
      setLoading(false)
    }
  }

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load() }, [catId])

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase()
    if (!s) return items
    return items.filter((t) => t.name.toLowerCase().includes(s) || String(t.parade_number).includes(s))
  }, [items, q])

  const historyByTroupe = useMemo(() => {
    const map = new Map<number, any>()
    history.forEach((h) => map.set(Number(h.troupe_id), h))
    return map
  }, [history])

  const troupeById = useMemo(() => {
    const map = new Map<number, any>()
    items.forEach((t) => map.set(Number(t.id), t))
    return map
  }, [items])

  return (
    <View style={{ flex: 1, backgroundColor: palette.bg, padding: 16, gap: 10 }}>
      <View
        style={{
          backgroundColor: palette.primary,
          borderRadius: 18,
          padding: 14,
          ...shadowCard,
        }}
      >
        <Text style={{ color: "#BFDBFE", fontSize: 11, fontWeight: "800", letterSpacing: 0.8 }}>COMPARSAS</Text>
        <Text style={{ color: "white", fontSize: 18, fontWeight: "800", marginTop: 2 }}>Lista de evaluación</Text>
        <Text style={{ color: "#DBEAFE", marginTop: 4, fontSize: 13 }}>
          Busque por nombre o número de desfile y entre a puntuar.
        </Text>
        <View style={{ marginTop: 10, flexDirection: "row", gap: 8 }}>
          <View style={{ backgroundColor: "rgba(255,255,255,0.14)", borderRadius: 10, paddingHorizontal: 10, paddingVertical: 5 }}>
            <Text style={{ color: "white", fontWeight: "700", fontSize: 12 }}>Total: {items.length}</Text>
          </View>
          <View style={{ backgroundColor: "rgba(255,255,255,0.14)", borderRadius: 10, paddingHorizontal: 10, paddingVertical: 5 }}>
            <Text style={{ color: "white", fontWeight: "700", fontSize: 12 }}>Evaluadas: {voted.size}</Text>
          </View>
        </View>
      </View>

      <PresidentBanner />

      <TextInput
        placeholder="Buscar comparsa o número..."
        value={q}
        onChangeText={setQ}
        placeholderTextColor="#94A3B8"
        style={{
          borderWidth: 1,
          borderColor: palette.border,
          backgroundColor: palette.surface,
          borderRadius: 14,
          padding: 12,
          color: palette.text,
        }}
      />

      <View
        style={{
          borderWidth: 1,
          borderColor: palette.border,
          backgroundColor: palette.surface,
          borderRadius: 14,
          padding: 12,
          ...shadowCard,
        }}
      >
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <Text style={{ color: palette.text, fontWeight: "800" }}>Mi historial en esta categoría</Text>
          <Pressable
            onPress={() => setShowHistory((v) => !v)}
            style={{
              borderWidth: 1,
              borderColor: palette.border,
              backgroundColor: palette.surfaceSoft,
              borderRadius: 10,
              paddingHorizontal: 10,
              paddingVertical: 6,
            }}
          >
            <Text style={{ color: palette.primary, fontWeight: "700", fontSize: 12 }}>
              {showHistory ? "Ocultar" : "Ver historial"}
            </Text>
          </Pressable>
        </View>
        {showHistory ? (
          history.length === 0 ? (
            <Text style={{ color: palette.textMuted, marginTop: 6, fontSize: 12 }}>Aún no has votado comparsas.</Text>
          ) : (
            <View style={{ marginTop: 8, gap: 8 }}>
              {history.map((h) => (
                <Pressable
                  key={h.troupe_id}
                  onPress={() => router.push(`/(judge)/vote/${catId}/${h.troupe_id}`)}
                  style={{
                    borderWidth: 1,
                    borderColor: palette.border,
                    borderRadius: 10,
                    backgroundColor: palette.surfaceSoft,
                    padding: 10,
                  }}
                >
                  <Text style={{ color: palette.text, fontWeight: "700" }}>
                    #{h.parade_number ?? troupeById.get(Number(h.troupe_id))?.parade_number ?? "-"} -{" "}
                    {h.troupe_name ?? troupeById.get(Number(h.troupe_id))?.name ?? `Comparsa ${h.troupe_id}`}
                  </Text>
                  <Text style={{ color: palette.textMuted, marginTop: 3, fontSize: 12 }}>
                    Total: {h.total_score} | Última edición: {h.updated_at ? String(h.updated_at).replace("T", " ").slice(0, 16) : "-"}
                  </Text>
                  {Array.isArray(h.criteria) && h.criteria.length ? (
                    <View style={{ marginTop: 6, gap: 3 }}>
                      {h.criteria.map((c: any) => (
                        <Text key={`${h.troupe_id}-${c.criterion_id}`} style={{ color: palette.textMuted, fontSize: 11 }}>
                          {c.criterion_name}: {c.score}/10
                        </Text>
                      ))}
                    </View>
                  ) : null}
                  <Text style={{ color: palette.primary, marginTop: 6, fontSize: 12, fontWeight: "700" }}>
                    Toque para modificar y reenviar
                  </Text>
                </Pressable>
              ))}
            </View>
          )
        ) : null}
      </View>

      <FlatList
        contentContainerStyle={{ paddingBottom: 14 }}
        data={filtered}
        keyExtractor={(x) => String(x.id)}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}
        renderItem={({ item }) => {
          const done = voted.has(item.id)
          const hist = historyByTroupe.get(Number(item.id))
          const savedScore = hist?.total_score
          const provinceFromRelation =
            item?.province && typeof item.province === "object" ? item.province?.name : null
          const provinceName =
            provinceFromRelation ||
            item?.province_name ||
            (typeof item?.province === "string" ? item.province : null) ||
            (typeof item?.provincia === "string" ? item.provincia : null) ||
            (typeof item?.origin_province === "string" ? item.origin_province : null) ||
            "Provincia no registrada"
          return (
            <Pressable
              onPress={() => router.push(`/(judge)/vote/${catId}/${item.id}`)}
              style={{
                borderWidth: 1,
                borderColor: palette.border,
                backgroundColor: palette.surface,
                borderRadius: 18,
                padding: 14,
                marginBottom: 10,
                ...shadowCard,
              }}
            >
              <Text style={{ fontWeight: "800", color: palette.text }}>
                #{item.parade_number} - {item.name}
              </Text>
              <Text style={{ color: palette.textMuted, marginTop: 4, fontSize: 12 }}>
                Provincia: {provinceName}
              </Text>
              <Text style={{ color: palette.primary, marginTop: 2, fontSize: 12, fontWeight: "700" }}>
                Mi puntaje guardado: {savedScore != null ? savedScore : "-"}
              </Text>
              <View style={{ marginTop: 8, flexDirection: "row", alignItems: "center", gap: 8 }}>
                <View
                  style={{
                    borderRadius: 999,
                    paddingHorizontal: 10,
                    paddingVertical: 4,
                    backgroundColor: done ? "#DCFCE7" : "#FEF3C7",
                  }}
                >
                  <Text style={{ color: done ? palette.success : palette.warning, fontWeight: "700", fontSize: 12 }}>
                    {done ? "Evaluada" : "Pendiente"}
                  </Text>
                </View>
              </View>
            </Pressable>
          )
        }}
        ListEmptyComponent={!loading ? <Text style={{ color: palette.textMuted }}>Sin comparsas.</Text> : null}
      />
    </View>
  )
}
