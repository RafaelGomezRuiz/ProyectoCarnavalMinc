import { http } from "@/src/api/http"
import { useAuth } from "@/src/auth/useAuth"
import { palette, shadowCard } from "@/src/ui/theme"
import { useEffect, useState } from "react"
import { ActivityIndicator, Text, View } from "react-native"

type President = {
  id: number
  name: string
  email: string
  role: "judge"
  is_president: boolean
}

export function PresidentBanner() {
  const { user } = useAuth()
  const [president, setPresident] = useState<President | null>(null)
  const [loading, setLoading] = useState(true)

  const judgeName =
    user?.name ??
    user?.full_name ??
    user?.nombre ??
    user?.display_name ??
    user?.username ??
    null
  const judgeIdentifier =
    user?.email ??
    user?.identifier ??
    user?.document ??
    user?.code ??
    (user?.id != null ? `ID ${user.id}` : null)
  const initials = (judgeName || "J")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((x: string) => x[0]?.toUpperCase() || "")
    .join("")

  useEffect(() => {
    let active = true
    ;(async () => {
      try {
        const { data } = await http.get("/president")
        if (active) setPresident(data?.president ?? null)
      } catch {
        if (active) setPresident(null)
      } finally {
        if (active) setLoading(false)
      }
    })()
    return () => {
      active = false
    }
  }, [])

  return (
    <View
      style={{
        backgroundColor: palette.accentSoft,
        borderColor: "#FCD34D",
        borderWidth: 1,
        borderRadius: 16,
        padding: 12,
        ...shadowCard,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
        <View
          style={{
            width: 38,
            height: 38,
            borderRadius: 999,
            backgroundColor: "#F59E0B",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Text style={{ color: "white", fontSize: 13, fontWeight: "800" }}>{initials}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ color: "#92400E", fontSize: 11, fontWeight: "800", letterSpacing: 0.8 }}>
            JURADO IDENTIFICADO
          </Text>
          <Text style={{ marginTop: 2, color: "#451A03", fontSize: 15, fontWeight: "700" }}>
            {judgeName || "Jurado autenticado"}
          </Text>
          <Text style={{ marginTop: 1, color: "#78350F", fontSize: 12 }}>
            {judgeIdentifier || "Sin identificador disponible"}
          </Text>
        </View>
      </View>

      <View style={{ marginTop: 10, borderTopWidth: 1, borderTopColor: "#FCD34D", paddingTop: 10 }}>
      <Text style={{ color: "#92400E", fontSize: 11, fontWeight: "800", letterSpacing: 0.8 }}>
        PRESIDENCIA DEL JURADO
      </Text>
      {loading ? (
        <View style={{ marginTop: 6, flexDirection: "row", alignItems: "center", gap: 8 }}>
          <ActivityIndicator size="small" color={palette.accent} />
          <Text style={{ color: "#78350F" }}>Consultando presidente...</Text>
        </View>
      ) : president ? (
        <>
          <Text style={{ marginTop: 6, color: "#451A03", fontSize: 15, fontWeight: "700" }}>{president.name}</Text>
          <Text style={{ marginTop: 2, color: "#78350F", fontSize: 12 }}>Presidente asignado</Text>
        </>
      ) : (
        <Text style={{ marginTop: 6, color: "#78350F", fontSize: 13 }}>Sin presidente asignado por el momento.</Text>
      )}
      </View>
    </View>
  )
}
