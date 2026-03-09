import { http } from "@/src/api/http"
import { canAccessMobileAdmin, canAccessMobileReports } from "@/src/auth/access"
import { useAuth } from "@/src/auth/useAuth"
import { getCachedJSON, setCachedJSON } from "@/src/offline/cache"
import { flushPendingVotes, getPendingVotesCount } from "@/src/offline/vote-queue"
import { palette, shadowCard } from "@/src/ui/theme"
import { useRouter } from "expo-router"
import { useCallback, useEffect, useState } from "react"
import { Alert, FlatList, Pressable, RefreshControl, Text, View } from "react-native"
import { PresidentBanner } from "@/components/president-banner"

export default function Home() {
  const router = useRouter()
  const { logout, user } = useAuth()

  const [items, setItems] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [pendingVotes, setPendingVotes] = useState(0)
  const openCount = items.filter((x) => !x.is_closed).length
  const closedCount = items.filter((x) => !!x.is_closed).length
const canAdmin = canAccessMobileAdmin(user)
const canReports = canAccessMobileReports(user)
const HOME_CATEGORIES_CACHE_KEY = "offline_home_categories_v1"

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const sync = await flushPendingVotes()
      setPendingVotes(sync.pending)
      const role = String(user?.role || "").toLowerCase()
      if (role === "judge") {
        const { data } = await http.get("/judge/my-categories")
        setItems(data)
        await setCachedJSON(HOME_CATEGORIES_CACHE_KEY, data || [])
      } else {
        setItems([])
      }
    } catch (e: any) {
      const status = Number(e?.response?.status || 0)
      if (status === 403) {
        setItems([])
      } else {
        const cached = await getCachedJSON<any[]>(HOME_CATEGORIES_CACHE_KEY)
        if (cached && cached.length) {
          setItems(cached)
          Alert.alert("Sin internet", "Se cargaron las categorías guardadas localmente.")
        } else {
          Alert.alert("Error", e?.response?.data?.message || "No se pudo cargar")
        }
      }
    } finally {
      setLoading(false)
    }
  }, [user?.role])

  useEffect(() => {
    ;(async () => {
      setPendingVotes(await getPendingVotesCount())
      await load()
    })()
  }, [load])

  async function onLogout() {
    await logout()
    router.replace("/(auth)/login")
  }

  return (
    <View style={{ flex: 1, backgroundColor: palette.bg, padding: 16 }}>
      <View
        style={{
          position: "absolute",
          width: 220,
          height: 220,
          borderRadius: 999,
          right: -90,
          top: -70,
          backgroundColor: "#DCE7FB",
        }}
      />
      <View
        style={{
          position: "absolute",
          width: 180,
          height: 180,
          borderRadius: 999,
          left: -80,
          bottom: 130,
          backgroundColor: "#FDEBD3",
        }}
      />
      <View
        style={{
          backgroundColor: palette.primary,
          borderRadius: 18,
          padding: 14,
          marginBottom: 12,
          ...shadowCard,
        }}
      >
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
          <View>
            <Text style={{ color: "#BFDBFE", fontSize: 11, fontWeight: "800", letterSpacing: 0.8 }}>JURADO</Text>
            <Text style={{ color: "white", fontSize: 20, fontWeight: "800", marginTop: 2 }}>Mis categorías</Text>
          </View>
          <View style={{ flexShrink: 1, flexDirection: "row", gap: 6, flexWrap: "wrap", justifyContent: "flex-end" }}>
            {user?.is_president ? (
              <Pressable
                onPress={() => router.push("/(judge)/voting-progress")}
                style={{ backgroundColor: "rgba(255,255,255,0.12)", borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8 }}
              >
                <Text style={{ color: "white", fontWeight: "700" }}>Control votos</Text>
              </Pressable>
            ) : null}
            {user?.is_president ? (
              <Pressable
                onPress={() => router.push("/(judge)/tie-breaks")}
                style={{ backgroundColor: "rgba(255,255,255,0.12)", borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8 }}
              >
                <Text style={{ color: "white", fontWeight: "700" }}>Desempates</Text>
              </Pressable>
            ) : null}
            {canReports ? (
              <Pressable
                onPress={() => router.push("/(judge)/admin-reports")}
                style={{ backgroundColor: "rgba(255,255,255,0.12)", borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8 }}
              >
                <Text style={{ color: "white", fontWeight: "700" }}>Reportes</Text>
              </Pressable>
            ) : null}
              <Pressable
                onPress={() => router.push("/(judge)/settings")}
                style={{ backgroundColor: "rgba(255,255,255,0.12)", borderRadius: 12, paddingHorizontal: 10, paddingVertical: 8 }}
              >
                <Text style={{ color: "white", fontWeight: "700", fontSize: 12 }}>Ajustes</Text>
              </Pressable>
            {canAdmin ? (
              <Pressable
                onPress={() => router.push("/(judge)/admin-tools")}
                style={{ backgroundColor: "rgba(255,255,255,0.12)", borderRadius: 12, paddingHorizontal: 10, paddingVertical: 8 }}
              >
                <Text style={{ color: "white", fontWeight: "700", fontSize: 12 }}>Panel</Text>
              </Pressable>
            ) : null}
            <Pressable
              onPress={onLogout}
              style={{ backgroundColor: "rgba(255,255,255,0.12)", borderRadius: 12, paddingHorizontal: 10, paddingVertical: 8 }}
            >
              <Text style={{ color: "white", fontWeight: "700", fontSize: 12 }}>Salir</Text>
            </Pressable>
          </View>
        </View>
        <Text style={{ color: "#DBEAFE", marginTop: 8, fontSize: 13 }}>
          Seleccione una categoría para evaluar comparsas asignadas.
        </Text>
        <View style={{ marginTop: 10, flexDirection: "row", gap: 8 }}>
          <View style={{ backgroundColor: "rgba(255,255,255,0.14)", borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6 }}>
            <Text style={{ color: "white", fontSize: 12, fontWeight: "700" }}>Abiertas: {openCount}</Text>
          </View>
          <View style={{ backgroundColor: "rgba(255,255,255,0.14)", borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6 }}>
            <Text style={{ color: "white", fontSize: 12, fontWeight: "700" }}>Cerradas: {closedCount}</Text>
          </View>
          {pendingVotes > 0 ? (
            <View style={{ backgroundColor: "rgba(255,255,255,0.14)", borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6 }}>
              <Text style={{ color: "white", fontSize: 12, fontWeight: "700" }}>Pendientes: {pendingVotes}</Text>
            </View>
          ) : null}
        </View>
      </View>

      <View style={{ marginBottom: 12 }}>
        <PresidentBanner />
      </View>

      <FlatList
        contentContainerStyle={{ paddingBottom: 16 }}
        data={items}
        keyExtractor={(x) => String(x.id)}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}
        renderItem={({ item }) => (
          <Pressable
            onPress={() => router.push(`/(judge)/category/${item.id}`)}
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
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <Text style={{ fontWeight: "800", color: palette.text, fontSize: 15 }}>{item.name}</Text>
              <View
                style={{
                  borderRadius: 999,
                  paddingHorizontal: 10,
                  paddingVertical: 5,
                  backgroundColor: item.is_closed ? "#DCFCE7" : "#FEF3C7",
                }}
              >
                <Text style={{ color: item.is_closed ? palette.success : palette.warning, fontWeight: "700", fontSize: 12 }}>
                  {item.is_closed ? "Cerrada" : "Abierta"}
                </Text>
              </View>
            </View>
            <Text style={{ color: palette.textMuted, marginTop: 6 }}>
              Toque para ver comparsas y registrar puntuaciones.
            </Text>
          </Pressable>
        )}
        ListEmptyComponent={!loading ? <Text style={{ color: palette.textMuted }}>No tienes categorías.</Text> : null}
      />
    </View>
  )
}
