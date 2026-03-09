import { http } from "@/src/api/http"
import { canAccessMobileAdmin, canAccessMobileReports } from "@/src/auth/access"
import { useAuth } from "@/src/auth/useAuth"
import { flushPendingVotes, getPendingVotesCount } from "@/src/offline/vote-queue"
import { palette, shadowCard } from "@/src/ui/theme"
import * as Device from "expo-device"
import * as LocalAuthentication from "expo-local-authentication"
import Constants from "expo-constants"
import { useRouter } from "expo-router"
import { useEffect, useMemo, useState, type ReactNode } from "react"
import { Alert, Platform, Pressable, ScrollView, Switch, Text, View } from "react-native"
import {
  getBoolPreference,
  getTextPreference,
  PREF_KEYS,
  setBoolPreference,
  setTextPreference,
} from "@/src/settings/preferences"

type A11yPrefs = {
  largeText: boolean
  highContrast: boolean
  reduceMotion: boolean
}

export default function SettingsPage() {
  const router = useRouter()
  const { user } = useAuth()
  const [loading, setLoading] = useState(true)
  const [biometricLock, setBiometricLock] = useState(false)
  const [pushEnabled, setPushEnabled] = useState(false)
  const [pushToken, setPushToken] = useState<string | null>(null)
  const [pendingVotes, setPendingVotes] = useState(0)
  const [syncBusy, setSyncBusy] = useState(false)
  const [a11y, setA11y] = useState<A11yPrefs>({
    largeText: false,
    highContrast: false,
    reduceMotion: false,
  })

  const canAdmin = canAccessMobileAdmin(user)
  const canReports = canAccessMobileReports(user)
  const fontSizeBase = useMemo(() => (a11y.largeText ? 17 : 14), [a11y.largeText])
  const bgCard = a11y.highContrast ? "#FFFFFF" : palette.surface
  const borderCard = a11y.highContrast ? "#0F172A" : palette.border
  const userRoleLabel = useMemo(() => {
    const role = String(user?.role || "judge").toLowerCase()
    if (role === "supervisor") return "Supervisor"
    if (role === "admin") return "Administrador"
    return "Jurado"
  }, [user?.role])

  useEffect(() => {
    ;(async () => {
      const [biometric, push, token, largeText, highContrast, reduceMotion, pending] = await Promise.all([
        getBoolPreference(PREF_KEYS.biometricLock),
        getBoolPreference(PREF_KEYS.pushEnabled),
        getTextPreference(PREF_KEYS.pushToken),
        getBoolPreference(PREF_KEYS.accessibilityLargeText),
        getBoolPreference(PREF_KEYS.accessibilityHighContrast),
        getBoolPreference(PREF_KEYS.accessibilityReduceMotion),
        getPendingVotesCount(),
      ])

      setBiometricLock(biometric)
      setPushEnabled(push)
      setPushToken(token)
      setPendingVotes(pending)
      setA11y({ largeText, highContrast, reduceMotion })
      setLoading(false)
    })()
  }, [])

  async function onToggleBiometric(next: boolean) {
    if (!next) {
      await setBoolPreference(PREF_KEYS.biometricLock, false)
      setBiometricLock(false)
      return
    }

    if (Platform.OS === "web") {
      Alert.alert("Biometría", "La validación biométrica no está disponible en web.")
      return
    }

    const hasHardware = await LocalAuthentication.hasHardwareAsync()
    const enrolled = await LocalAuthentication.isEnrolledAsync()
    if (!hasHardware || !enrolled) {
      Alert.alert("Biometría", "No hay biometría configurada en este dispositivo.")
      return
    }

    const auth = await LocalAuthentication.authenticateAsync({
      promptMessage: "Activar desbloqueo biométrico",
      fallbackLabel: "Usar código",
    })

    if (!auth.success) {
      Alert.alert("Biometría", "No se pudo validar la biometría.")
      return
    }

    await setBoolPreference(PREF_KEYS.biometricLock, true)
    setBiometricLock(true)
  }

  async function registerPush() {
    const isExpoGo = Constants.appOwnership === "expo"
    if (isExpoGo && Platform.OS === "android") {
      Alert.alert(
        "Notificaciones",
        "En Expo Go para Android las notificaciones remotas no están disponibles. Use un development build o APK."
      )
      return null
    }

    const Notifications = await import("expo-notifications")
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: false,
        shouldSetBadge: false,
      }),
    })

    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync("default", {
        name: "default",
        importance: Notifications.AndroidImportance.MAX,
      })
    }

    if (!Device.isDevice) {
      Alert.alert("Notificaciones", "En simulador/emulador no se genera token push.")
      return null
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync()
    let finalStatus = existingStatus
    if (existingStatus !== "granted") {
      const { status } = await Notifications.requestPermissionsAsync()
      finalStatus = status
    }
    if (finalStatus !== "granted") {
      Alert.alert("Notificaciones", "Permiso no concedido.")
      return null
    }

    const projectId = Constants.expoConfig?.extra?.eas?.projectId as string | undefined
    const token = (await Notifications.getExpoPushTokenAsync({ projectId })).data
    return token
  }

  async function onTogglePush(next: boolean) {
    if (!next) {
      await setBoolPreference(PREF_KEYS.pushEnabled, false)
      setPushEnabled(false)
      return
    }

    try {
      const token = await registerPush()
      if (!token) return

      await setTextPreference(PREF_KEYS.pushToken, token)
      await setBoolPreference(PREF_KEYS.pushEnabled, true)
      setPushToken(token)
      setPushEnabled(true)

      try {
        await http.post("/me/push-token", { token, platform: Platform.OS })
      } catch {}
    } catch {
      Alert.alert("Notificaciones", "No se pudo activar las notificaciones.")
    }
  }

  async function onToggleA11y(key: keyof A11yPrefs, value: boolean) {
    setA11y((prev) => ({ ...prev, [key]: value }))
    const mapping: Record<keyof A11yPrefs, string> = {
      largeText: PREF_KEYS.accessibilityLargeText,
      highContrast: PREF_KEYS.accessibilityHighContrast,
      reduceMotion: PREF_KEYS.accessibilityReduceMotion,
    }
    await setBoolPreference(mapping[key], value)
  }

  async function syncNow() {
    setSyncBusy(true)
    try {
      const result = await flushPendingVotes()
      setPendingVotes(result.pending)
      Alert.alert(
        "Sincronización completada",
        `Enviadas: ${result.sent}\nDescartadas: ${result.discarded}\nPendientes: ${result.pending}`
      )
    } catch (e: any) {
      Alert.alert("Sincronización", e?.message || "No se pudo sincronizar en este momento.")
    } finally {
      setSyncBusy(false)
    }
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: palette.bg }}
      contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 24 }}
    >
      <View style={{ backgroundColor: palette.primary, borderRadius: 18, padding: 14, ...shadowCard }}>
        <Text style={{ color: "#BFDBFE", fontSize: 11, fontWeight: "800", letterSpacing: 0.8 }}>AJUSTES</Text>
        <Text style={{ color: "white", fontSize: 20, fontWeight: "800", marginTop: 2 }}>Centro de control</Text>
        <Text style={{ color: "#DBEAFE", marginTop: 6, fontSize: 13 }}>
          Seguridad, sincronización, accesibilidad y accesos administrativos.
        </Text>
      </View>

      <Section title="Perfil institucional" bgCard={bgCard} borderCard={borderCard}>
        <Text style={{ color: palette.text, fontWeight: "700", fontSize: fontSizeBase + 1 }}>{user?.name || "Usuario"}</Text>
        <Text style={{ color: palette.textMuted, marginTop: 2, fontSize: fontSizeBase }}>{user?.email || "-"}</Text>
        <View style={{ marginTop: 8, alignSelf: "flex-start", backgroundColor: palette.primarySoft, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 }}>
          <Text style={{ color: palette.primary, fontWeight: "800", fontSize: 12 }}>{userRoleLabel}</Text>
        </View>
      </Section>

      {canAdmin ? (
        <Section title="Accesos rápidos administrativos" bgCard={bgCard} borderCard={borderCard}>
          <QuickButton label="Panel administrativo" onPress={() => router.push("/(judge)/admin-tools")} />
          <QuickButton label="Reportes institucionales" onPress={() => router.push("/(judge)/admin-reports")} />
          <QuickButton label="Historial de jurados" onPress={() => router.push("/(judge)/admin-judge-history")} />
        </Section>
      ) : null}
      {!canAdmin && canReports ? (
        <Section title="Accesos de presidencia" bgCard={bgCard} borderCard={borderCard}>
          <QuickButton label="Reportes institucionales" onPress={() => router.push("/(judge)/admin-reports")} />
        </Section>
      ) : null}

      <Section title="Sincronización offline" bgCard={bgCard} borderCard={borderCard}>
        <Text style={{ color: palette.textMuted, fontSize: fontSizeBase }}>
          Evaluaciones pendientes en este dispositivo: <Text style={{ color: palette.text, fontWeight: "800" }}>{pendingVotes}</Text>
        </Text>
        <View style={{ flexDirection: "row", gap: 8, marginTop: 10 }}>
          <Pressable
            onPress={syncNow}
            disabled={syncBusy}
            style={{
              flex: 1,
              borderWidth: 1,
              borderColor: "#9BD7C0",
              backgroundColor: "#E9F8F2",
              borderRadius: 10,
              paddingVertical: 10,
              alignItems: "center",
              opacity: syncBusy ? 0.7 : 1,
            }}
          >
            <Text style={{ color: "#0E7C5C", fontWeight: "800" }}>{syncBusy ? "Sincronizando..." : "Sincronizar ahora"}</Text>
          </Pressable>
        </View>
        <Text style={{ color: palette.textMuted, marginTop: 8, fontSize: 12 }}>
          Limpiar pendientes está disponible solo en el Panel administrativo.
        </Text>
      </Section>

      <Section title="Seguridad" bgCard={bgCard} borderCard={borderCard}>
        <SettingRow label="Desbloqueo biométrico" value={biometricLock} onValueChange={onToggleBiometric} />
      </Section>

      <Section title="Accesibilidad" bgCard={bgCard} borderCard={borderCard}>
        <SettingRow label="Texto grande" value={a11y.largeText} onValueChange={(v) => onToggleA11y("largeText", v)} />
        <SettingRow label="Alto contraste" value={a11y.highContrast} onValueChange={(v) => onToggleA11y("highContrast", v)} />
        <SettingRow label="Reducir movimiento" value={a11y.reduceMotion} onValueChange={(v) => onToggleA11y("reduceMotion", v)} />
      </Section>

      <Section title="Notificaciones" bgCard={bgCard} borderCard={borderCard}>
        <SettingRow label="Activar notificaciones push" value={pushEnabled} onValueChange={onTogglePush} />
        <Text style={{ color: palette.textMuted, marginTop: 8, fontSize: fontSizeBase - 1 }}>
          {pushToken ? `Token: ${pushToken.slice(0, 24)}...` : "Sin token registrado"}
        </Text>
      </Section>

      <Section title="Guía rápida de uso" bgCard={bgCard} borderCard={borderCard}>
        <Text style={{ color: palette.textMuted, marginTop: 2, fontSize: fontSizeBase }}>
          1. Inicie sesión con su correo y contraseña.
        </Text>
        <Text style={{ color: palette.textMuted, fontSize: fontSizeBase }}>
          2. Entre a una categoría asignada y seleccione una comparsa.
        </Text>
        <Text style={{ color: palette.textMuted, fontSize: fontSizeBase }}>
          3. Puntúe cada criterio y pulse Enviar evaluación.
        </Text>
        <Text style={{ color: palette.textMuted, fontSize: fontSizeBase }}>
          4. Si no hay internet, la app guardará y sincronizará automáticamente al reconectar.
        </Text>
      </Section>

      <Pressable
        onPress={() =>
          Alert.alert(
            "Soporte",
            "Si tiene problemas de acceso, evaluación o sincronización, contacte al equipo técnico del evento."
          )
        }
        style={{
          backgroundColor: palette.surfaceSoft,
          borderWidth: 1,
          borderColor: palette.border,
          borderRadius: 12,
          padding: 12,
          alignItems: "center",
        }}
      >
        <Text style={{ color: palette.text, fontWeight: "700" }}>{loading ? "Cargando..." : "Ayuda y soporte"}</Text>
      </Pressable>
    </ScrollView>
  )
}

function Section({
  title,
  children,
  bgCard,
  borderCard,
}: {
  title: string
  children: ReactNode
  bgCard: string
  borderCard: string
}) {
  return (
    <View style={{ borderWidth: 1, borderColor: borderCard, borderRadius: 16, padding: 14, backgroundColor: bgCard, ...shadowCard }}>
      <Text style={{ color: palette.text, fontWeight: "800", fontSize: 15 }}>{title}</Text>
      <View style={{ marginTop: 8 }}>{children}</View>
    </View>
  )
}

function SettingRow({
  label,
  value,
  onValueChange,
}: {
  label: string
  value: boolean
  onValueChange: (next: boolean) => void | Promise<void>
}) {
  return (
    <View
      style={{
        marginTop: 10,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 12,
      }}
      accessible
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value }}
    >
      <Text style={{ color: palette.text, fontWeight: "600", flex: 1 }}>{label}</Text>
      <Switch value={value} onValueChange={onValueChange} />
    </View>
  )
}

function QuickButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={{
        marginTop: 8,
        borderWidth: 1,
        borderColor: "#B6CBF2",
        backgroundColor: palette.primarySoft,
        borderRadius: 10,
        paddingVertical: 10,
        alignItems: "center",
      }}
    >
      <Text style={{ color: palette.primary, fontWeight: "800" }}>{label}</Text>
    </Pressable>
  )
}
