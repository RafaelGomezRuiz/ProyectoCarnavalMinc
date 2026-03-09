import { http } from "@/src/api/http"
import { canAccessMobileAdmin } from "@/src/auth/access"
import { useAuth } from "@/src/auth/useAuth"
import { clearPendingVotes, getPendingVotesCount } from "@/src/offline/vote-queue"
import { palette, shadowCard } from "@/src/ui/theme"
import { useRouter } from "expo-router"
import { useEffect, useMemo, useState } from "react"
import { Alert, Pressable, RefreshControl, ScrollView, Text, View } from "react-native"

type CategoryItem = {
  id: number
  name: string
  is_closed: boolean
}

type JudgeItem = {
  id: number
  name: string
  email: string
  is_president?: boolean
}

export default function AdminToolsPage() {
  const router = useRouter()
  const { user } = useAuth()
  const [loading, setLoading] = useState(false)
  const [busyAction, setBusyAction] = useState<string | null>(null)
  const [categories, setCategories] = useState<CategoryItem[]>([])
  const [judges, setJudges] = useState<JudgeItem[]>([])
  const [pendingVotes, setPendingVotes] = useState(0)

  const canAccess = canAccessMobileAdmin(user)
  const openCount = useMemo(() => categories.filter((c) => !c.is_closed).length, [categories])
  const closedCount = useMemo(() => categories.filter((c) => c.is_closed).length, [categories])

  async function load() {
    setLoading(true)
    try {
      const [catRes, judgeRes] = await Promise.all([
        http.get("/admin/categories"),
        http.get("/admin/judges"),
      ])
      setCategories(catRes.data || [])
      setJudges(judgeRes.data || [])
      setPendingVotes(await getPendingVotesCount())
    } catch (e: any) {
      Alert.alert("Error", e?.response?.data?.message || "No se pudo cargar el panel administrativo.")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (canAccess) load()
  }, [canAccess])

  function withConfirm(title: string, message: string, action: () => Promise<void>) {
    Alert.alert(title, message, [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Confirmar",
        style: "destructive",
        onPress: () => {
          action().catch((e: any) => {
            Alert.alert("Error", e?.response?.data?.message || "No se pudo completar la acción.")
          })
        },
      },
    ])
  }

  async function closeAllCategories() {
    setBusyAction("close-all")
    try {
      const { data } = await http.post("/admin/categories/close-all")
      Alert.alert("Operación completada", `${data?.message || "Categorías cerradas."}`)
      await load()
    } finally {
      setBusyAction(null)
    }
  }

  async function openAllCategories() {
    setBusyAction("open-all")
    try {
      const { data } = await http.post("/admin/categories/open-all")
      Alert.alert("Operación completada", `${data?.message || "Categorías abiertas."}`)
      await load()
    } finally {
      setBusyAction(null)
    }
  }

  async function resetAllVotes() {
    setBusyAction("reset-all-votes")
    try {
      const { data } = await http.post("/admin/judges/reset-all-votes")
      Alert.alert("Operación completada", `${data?.message || "Votos reseteados."}\nTotal: ${data?.votes_reset ?? 0}`)
      await load()
    } finally {
      setBusyAction(null)
    }
  }

  async function resetJudgeVotes(judge: JudgeItem) {
    setBusyAction(`reset-${judge.id}`)
    try {
      const { data } = await http.post(`/admin/judges/${judge.id}/reset-votes`)
      Alert.alert("Jurado actualizado", `${judge.name}\nVotos reseteados: ${data?.votes_reset ?? 0}`)
      await load()
    } finally {
      setBusyAction(null)
    }
  }

  async function clearLocalPendingVotes() {
    setBusyAction("clear-local-pending")
    try {
      await clearPendingVotes()
      setPendingVotes(0)
      Alert.alert("Operación completada", "Se limpiaron las evaluaciones pendientes guardadas localmente.")
    } finally {
      setBusyAction(null)
    }
  }

  if (!canAccess) {
    return (
      <View style={{ flex: 1, backgroundColor: palette.bg, padding: 18, justifyContent: "center" }}>
        <View style={{ backgroundColor: palette.surface, borderWidth: 1, borderColor: palette.border, borderRadius: 16, padding: 16 }}>
          <Text style={{ color: palette.text, fontWeight: "800", fontSize: 18 }}>Acceso restringido</Text>
          <Text style={{ color: palette.textMuted, marginTop: 8 }}>
            Esta sección administrativa solo está habilitada para cuentas con permisos de supervisión.
          </Text>
        </View>
      </View>
    )
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: palette.bg }}
      contentContainerStyle={{ padding: 16, paddingBottom: 24, gap: 12 }}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}
    >
      <View style={{ backgroundColor: palette.primary, borderRadius: 18, padding: 14, ...shadowCard }}>
        <Text style={{ color: "#BFDBFE", fontSize: 11, fontWeight: "800", letterSpacing: 0.8 }}>ADMINISTRACIÓN</Text>
        <Text style={{ color: "white", fontSize: 20, fontWeight: "800", marginTop: 2 }}>Control institucional</Text>
        <Text style={{ color: "#DBEAFE", marginTop: 6, fontSize: 13 }}>
          Gestión rápida de categorías y votaciones desde móvil.
        </Text>
        <View style={{ flexDirection: "row", gap: 8, marginTop: 10 }}>
          <Badge label={`Abiertas: ${openCount}`} bg="#FEF3C7" fg={palette.warning} />
          <Badge label={`Cerradas: ${closedCount}`} bg="#DCFCE7" fg={palette.success} />
          <Badge label={`Jurados: ${judges.length}`} bg={palette.primarySoft} fg={palette.primary} />
        </View>
      </View>

      <View style={{ backgroundColor: palette.surface, borderRadius: 16, borderWidth: 1, borderColor: palette.border, padding: 12, ...shadowCard }}>
        <Text style={{ color: palette.text, fontWeight: "800", fontSize: 15 }}>Acciones globales</Text>
        <Text style={{ color: palette.textMuted, marginTop: 4, fontSize: 12 }}>Use estas acciones al finalizar o reiniciar una jornada.</Text>

        <View style={{ marginTop: 10, gap: 8 }}>
          <ActionButton
            label="Cerrar todas las categorías"
            color={palette.warning}
            disabled={busyAction !== null}
            onPress={() =>
              withConfirm(
                "Cerrar categorías",
                "Se cerrarán todas las categorías abiertas y se bloquearán votos/ediciones.",
                closeAllCategories
              )
            }
          />
          <ActionButton
            label="Abrir todas las categorías"
            color={palette.success}
            disabled={busyAction !== null}
            onPress={() =>
              withConfirm(
                "Abrir categorías",
                "Se reabrirán las categorías cerradas para permitir edición/votación.",
                openAllCategories
              )
            }
          />
          <ActionButton
            label="Resetear todos los votos"
            color={palette.danger}
            disabled={busyAction !== null}
            onPress={() =>
              withConfirm(
                "Reset general",
                "Esta acción eliminará todas las evaluaciones guardadas. ¿Desea continuar?",
                resetAllVotes
              )
            }
          />
        </View>
      </View>

      <View style={{ backgroundColor: palette.surface, borderRadius: 16, borderWidth: 1, borderColor: palette.border, padding: 12, ...shadowCard }}>
        <Text style={{ color: palette.text, fontWeight: "800", fontSize: 15 }}>Control offline local</Text>
        <Text style={{ color: palette.textMuted, marginTop: 4, fontSize: 12 }}>
          Pendientes en este dispositivo: {pendingVotes}
        </Text>
        <ActionButton
          label="Limpiar pendientes locales"
          color={palette.danger}
          disabled={busyAction !== null}
          onPress={() =>
            withConfirm(
              "Limpiar pendientes",
              "Esto borrará las evaluaciones pendientes guardadas localmente en este dispositivo.",
              clearLocalPendingVotes
            )
          }
        />
      </View>

      <View style={{ backgroundColor: palette.surface, borderRadius: 16, borderWidth: 1, borderColor: palette.border, padding: 12, ...shadowCard }}>
        <Text style={{ color: palette.text, fontWeight: "800", fontSize: 15 }}>Resultados y reportes</Text>
        <Text style={{ color: palette.textMuted, marginTop: 4, fontSize: 12 }}>
          Consulte ranking por categoría, matriz por jurado y descarga en PDF.
        </Text>
        <Pressable
          onPress={() => router.push("/(judge)/admin-reports")}
          style={{
            marginTop: 10,
            backgroundColor: palette.primarySoft,
            borderColor: "#B6CBF2",
            borderWidth: 1,
            borderRadius: 12,
            paddingHorizontal: 12,
            paddingVertical: 10,
          }}
        >
          <Text style={{ color: palette.primary, fontWeight: "800", textAlign: "center" }}>Abrir reportes</Text>
        </Pressable>
      </View>

      <View style={{ backgroundColor: palette.surface, borderRadius: 16, borderWidth: 1, borderColor: palette.border, padding: 12, ...shadowCard }}>
        <Text style={{ color: palette.text, fontWeight: "800", fontSize: 15 }}>Historial y edición de jurados</Text>
        <Text style={{ color: palette.textMuted, marginTop: 4, fontSize: 12 }}>
          Visualice todo lo marcado por cada jurado y modifique evaluaciones por criterio.
        </Text>
        <Pressable
          onPress={() => router.push("/(judge)/admin-judge-history")}
          style={{
            marginTop: 10,
            backgroundColor: "#E9F8F2",
            borderColor: "#9BD7C0",
            borderWidth: 1,
            borderRadius: 12,
            paddingHorizontal: 12,
            paddingVertical: 10,
          }}
        >
          <Text style={{ color: "#0E7C5C", fontWeight: "800", textAlign: "center" }}>Abrir historial de jurados</Text>
        </Pressable>
      </View>

      <View style={{ backgroundColor: palette.surface, borderRadius: 16, borderWidth: 1, borderColor: palette.border, padding: 12, ...shadowCard }}>
        <Text style={{ color: palette.text, fontWeight: "800", fontSize: 15 }}>Reset por jurado</Text>
        <Text style={{ color: palette.textMuted, marginTop: 4, fontSize: 12 }}>
          Permite limpiar votaciones individuales si se requiere una corrección.
        </Text>

        <View style={{ marginTop: 10, gap: 8 }}>
          {judges.map((judge) => (
            <View
              key={judge.id}
              style={{
                borderWidth: 1,
                borderColor: palette.border,
                borderRadius: 12,
                padding: 10,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                backgroundColor: "#FAFCFF",
              }}
            >
              <View style={{ flex: 1, paddingRight: 8 }}>
                <Text style={{ color: palette.text, fontWeight: "700" }}>
                  {judge.name} {judge.is_president ? "(Presidente)" : ""}
                </Text>
                <Text style={{ color: palette.textMuted, fontSize: 12 }}>{judge.email}</Text>
              </View>
              <Pressable
                disabled={busyAction !== null}
                onPress={() =>
                  withConfirm(
                    "Reset por jurado",
                    `Se resetearán los votos de ${judge.name}.`,
                    () => resetJudgeVotes(judge)
                  )
                }
                style={{
                  backgroundColor: "#FEE2E2",
                  borderColor: "#FCA5A5",
                  borderWidth: 1,
                  borderRadius: 10,
                  paddingHorizontal: 10,
                  paddingVertical: 8,
                }}
              >
                <Text style={{ color: "#991B1B", fontWeight: "800", fontSize: 12 }}>Resetear</Text>
              </Pressable>
            </View>
          ))}
          {!loading && judges.length === 0 ? (
            <Text style={{ color: palette.textMuted }}>No hay jurados disponibles.</Text>
          ) : null}
        </View>
      </View>
    </ScrollView>
  )
}

function Badge({ label, bg, fg }: { label: string; bg: string; fg: string }) {
  return (
    <View style={{ backgroundColor: bg, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6 }}>
      <Text style={{ color: fg, fontSize: 12, fontWeight: "800" }}>{label}</Text>
    </View>
  )
}

function ActionButton({
  label,
  color,
  disabled,
  onPress,
}: {
  label: string
  color: string
  disabled?: boolean
  onPress: () => void
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={{
        backgroundColor: `${color}22`,
        borderColor: `${color}66`,
        borderWidth: 1,
        borderRadius: 12,
        paddingHorizontal: 12,
        paddingVertical: 10,
      }}
    >
      <Text style={{ color, fontWeight: "800", textAlign: "center" }}>{label}</Text>
    </Pressable>
  )
}
