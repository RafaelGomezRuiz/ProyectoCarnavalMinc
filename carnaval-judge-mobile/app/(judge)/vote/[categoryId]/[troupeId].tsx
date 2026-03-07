import { http } from "@/src/api/http"
import { enqueueOrReplacePendingVote, isLikelyOfflineError } from "@/src/offline/vote-queue"
import { PresidentBanner } from "@/components/president-banner"
import { palette, shadowCard } from "@/src/ui/theme"
import Slider from "@react-native-community/slider"
import { useLocalSearchParams, useRouter } from "expo-router"
import { useEffect, useMemo, useState } from "react"
import { Alert, FlatList, Pressable, Text, View } from "react-native"

const DURATION_SECONDS = 10 * 60

export default function VotePage() {
  const router = useRouter()
  const { categoryId, troupeId } = useLocalSearchParams<{ categoryId: string; troupeId: string }>()
  const catId = Number(categoryId)
  const trId = Number(troupeId)

  const [criteria, setCriteria] = useState<{ id: number; name: string }[]>([])
  const [scores, setScores] = useState<Record<number, number>>({})
  const [busy, setBusy] = useState(false)
  const [hasExistingVote, setHasExistingVote] = useState(false)
  const [allowVoteEdit, setAllowVoteEdit] = useState(true)
  const [secondsLeft, setSecondsLeft] = useState(DURATION_SECONDS)
  const [running, setRunning] = useState(true)

  async function load() {
    try {
      const [criteriaRes, histRes] = await Promise.all([
        http.get("/judge/criteria", { params: { category_id: catId } }),
        http.get(`/judge/categories/${catId}/history`),
      ])
      const catsRes = await http.get("/judge/my-categories")

      const rows = histRes.data?.history || []
      const current = rows.find((x: any) => Number(x?.troupe_id) === trId)
      const votedIds = new Set((histRes.data?.voted_troupe_ids || []).map((x: any) => Number(x)))
      const categoryMeta = (catsRes.data || []).find((x: any) => Number(x?.id) === catId)

      setHasExistingVote(votedIds.has(trId))
      setAllowVoteEdit(!!categoryMeta?.allow_vote_edit)
      const existingScores: Record<string, number> = {}
      if (current?.criteria?.length) {
        current.criteria.forEach((c: any) => {
          existingScores[String(c.criterion_id)] = Number(c.score)
        })
      }

      const data = criteriaRes.data || []

      setCriteria(data)
      setScores(() => {
        const next: Record<number, number> = {}
        data.forEach((c: any) => {
          next[c.id] = Number(existingScores[c.id] ?? existingScores[String(c.id)] ?? 1)
        })
        return next
      })
    } catch (e: any) {
      Alert.alert("Error", e?.response?.data?.message || "No se pudo cargar criterios")
    }
  }

  useEffect(() => { load() }, [catId, trId])
  useEffect(() => {
    setSecondsLeft(DURATION_SECONDS)
    setRunning(true)
  }, [trId])

  useEffect(() => {
    if (!running || secondsLeft <= 0) return

    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0))
    }, 1000)

    return () => clearInterval(timer)
  }, [running, secondsLeft])

  const total = useMemo(() => criteria.reduce((acc, c) => acc + (scores[c.id] || 0), 0), [criteria, scores])
  const timeLabel = useMemo(() => {
    const m = Math.floor(secondsLeft / 60).toString().padStart(2, "0")
    const s = (secondsLeft % 60).toString().padStart(2, "0")
    return `${m}:${s}`
  }, [secondsLeft])
  const timeColor = secondsLeft <= 120 ? "#B91C1C" : palette.text

  function validate(): string {
    if (criteria.length === 0) return "No hay criterios."
    for (const c of criteria) {
      const v = scores[c.id]
      if (v == null || v < 1 || v > 10) return `Puntuación inválida en ${c.name}`
    }
    return ""
  }

  async function submit() {
    const msg = validate()
    if (msg) return Alert.alert("Validación", msg)
    if (hasExistingVote && !allowVoteEdit) {
      return Alert.alert(
        "Edición bloqueada",
        "Ya evaluaste esta comparsa y la API actual no tiene habilitada la edición para esta categoría."
      )
    }

    setBusy(true)
    try {
      const payloadScores: Record<number, number> = {}
      criteria.forEach((c) => (payloadScores[c.id] = Number(scores[c.id])))

      await http.post("/judge/votes/submit", {
        troupe_id: trId,
        scores: payloadScores,
      })
      setHasExistingVote(true)
      Alert.alert("OK", "Evaluación enviada.")
      router.replace(`/(judge)/category/${catId}`)
    } catch (e: any) {
      if (isLikelyOfflineError(e)) {
        const payloadScores: Record<number, number> = {}
        criteria.forEach((c) => (payloadScores[c.id] = Number(scores[c.id])))
        await enqueueOrReplacePendingVote({
          category_id: catId,
          troupe_id: trId,
          scores: payloadScores,
        })
        setHasExistingVote(true)
        Alert.alert(
          "Guardado sin internet",
          "Tu evaluación quedó guardada en el dispositivo y se enviará automáticamente cuando vuelva la conexión."
        )
        router.replace(`/(judge)/category/${catId}`)
        return
      }

      const msg = e?.response?.data?.message || "No se pudo enviar"
      if (String(msg).toLowerCase().includes("no está habilitada la edición")) {
        setAllowVoteEdit(false)
        Alert.alert("Error", "La API del servidor aún tiene bloqueada la edición para esta categoría.")
        return
      }
      Alert.alert("Error", msg)
    } finally {
      setBusy(false)
    }
  }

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
        <Text style={{ color: "#BFDBFE", fontSize: 11, fontWeight: "800", letterSpacing: 0.8 }}>EVALUACIÓN</Text>
        <Text style={{ color: "white", fontSize: 18, fontWeight: "800", marginTop: 2 }}>Registro de puntajes</Text>
        <Text style={{ color: "#DBEAFE", marginTop: 6 }}>Total parcial: {total}</Text>
        <View style={{ marginTop: 10, height: 6, borderRadius: 999, backgroundColor: "rgba(255,255,255,0.2)", overflow: "hidden" }}>
          <View style={{ height: 6, width: `${Math.min(100, Math.max(0, (total / Math.max(1, criteria.length * 10)) * 100))}%`, backgroundColor: "#FDE68A" }} />
        </View>
      </View>

      <PresidentBanner />
      <View
        style={{
          borderWidth: 1,
          borderColor: palette.border,
          backgroundColor: palette.surface,
          borderRadius: 14,
          paddingVertical: 8,
          paddingHorizontal: 10,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          ...shadowCard,
        }}
      >
        <View>
          <Text style={{ color: palette.textMuted, fontSize: 11, fontWeight: "700" }}>TIEMPO EN TARIMA</Text>
          <Text style={{ color: timeColor, fontSize: 18, fontWeight: "800" }}>{timeLabel}</Text>
        </View>
        <View style={{ flexDirection: "row", gap: 8 }}>
          <Pressable
            onPress={() => setRunning((v) => !v)}
            style={{
              borderWidth: 1,
              borderColor: palette.border,
              borderRadius: 10,
              paddingVertical: 6,
              paddingHorizontal: 10,
              backgroundColor: palette.surfaceSoft,
            }}
          >
            <Text style={{ color: palette.text, fontWeight: "700", fontSize: 12 }}>
              {running ? "Pausar" : "Reanudar"}
            </Text>
          </Pressable>
          <Pressable
            onPress={() => {
              setSecondsLeft(DURATION_SECONDS)
              setRunning(true)
            }}
            style={{
              borderWidth: 1,
              borderColor: palette.border,
              borderRadius: 10,
              paddingVertical: 6,
              paddingHorizontal: 10,
              backgroundColor: palette.surfaceSoft,
            }}
          >
            <Text style={{ color: palette.text, fontWeight: "700", fontSize: 12 }}>Reiniciar</Text>
          </Pressable>
        </View>
      </View>

      <FlatList
        contentContainerStyle={{ paddingBottom: 8 }}
        data={criteria}
        keyExtractor={(x) => String(x.id)}
        renderItem={({ item }) => (
          <View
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
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <Text style={{ fontWeight: "800", color: palette.text, flex: 1, paddingRight: 10 }}>{item.name}</Text>
              <Text style={{ color: palette.textMuted, fontWeight: "700" }}>{scores[item.id] || 1}/10</Text>
            </View>

            <Slider
              style={{ marginTop: 10 }}
              minimumValue={1}
              maximumValue={10}
              step={1}
              value={scores[item.id] || 1}
              onValueChange={(v) => setScores((s) => ({ ...s, [item.id]: v }))}
              minimumTrackTintColor={palette.primary}
              maximumTrackTintColor="#CBD5E1"
            />

            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 10 }}>
              {Array.from({ length: 10 }).map((_, i) => {
                const n = i + 1
                const active = (scores[item.id] || 1) === n
                return (
                  <Pressable
                    key={n}
                    onPress={() => setScores((s) => ({ ...s, [item.id]: n }))}
                    style={{
                      paddingVertical: 6,
                      paddingHorizontal: 10,
                      borderRadius: 10,
                      borderWidth: 1,
                      borderColor: active ? palette.primary : palette.border,
                      backgroundColor: active ? palette.primary : palette.surfaceSoft,
                    }}
                  >
                    <Text style={{ color: active ? "white" : palette.text, fontWeight: "700" }}>{n}</Text>
                  </Pressable>
                )
              })}
            </View>
          </View>
        )}
      />

      <Pressable
        disabled={busy || (hasExistingVote && !allowVoteEdit)}
        onPress={submit}
        style={{
          backgroundColor: palette.primary,
          padding: 14,
          borderRadius: 16,
          alignItems: "center",
          opacity: busy || (hasExistingVote && !allowVoteEdit) ? 0.6 : 1,
          ...shadowCard,
        }}
      >
        <Text style={{ color: "white", fontWeight: "700" }}>
          {busy ? "Enviando..." : hasExistingVote && !allowVoteEdit ? "Edición bloqueada" : "Enviar evaluación"}
        </Text>
      </Pressable>
    </View>
  )
}
