import { http } from "@/src/api/http"
import { palette, shadowCard } from "@/src/ui/theme"
import * as Device from "expo-device"
import * as LocalAuthentication from "expo-local-authentication"
import Constants from "expo-constants"
import { useEffect, useMemo, useState } from "react"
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
  const [loading, setLoading] = useState(true)
  const [biometricLock, setBiometricLock] = useState(false)
  const [pushEnabled, setPushEnabled] = useState(false)
  const [pushToken, setPushToken] = useState<string | null>(null)
  const [a11y, setA11y] = useState<A11yPrefs>({
    largeText: false,
    highContrast: false,
    reduceMotion: false,
  })

  useEffect(() => {
    ;(async () => {
      const [biometric, push, token, largeText, highContrast, reduceMotion] = await Promise.all([
        getBoolPreference(PREF_KEYS.biometricLock),
        getBoolPreference(PREF_KEYS.pushEnabled),
        getTextPreference(PREF_KEYS.pushToken),
        getBoolPreference(PREF_KEYS.accessibilityLargeText),
        getBoolPreference(PREF_KEYS.accessibilityHighContrast),
        getBoolPreference(PREF_KEYS.accessibilityReduceMotion),
      ])

      setBiometricLock(biometric)
      setPushEnabled(push)
      setPushToken(token)
      setA11y({ largeText, highContrast, reduceMotion })
      setLoading(false)
    })()
  }, [])

  const fontSizeBase = useMemo(() => (a11y.largeText ? 17 : 14), [a11y.largeText])
  const bgCard = a11y.highContrast ? "#FFFFFF" : palette.surface
  const borderCard = a11y.highContrast ? "#0F172A" : palette.border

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

      // Intento opcional de registrar token en backend.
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

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: palette.bg }}
      contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 24 }}
    >
      <View
        style={{
          backgroundColor: palette.primary,
          borderRadius: 18,
          padding: 14,
          ...shadowCard,
        }}
      >
        <Text style={{ color: "#BFDBFE", fontSize: 11, fontWeight: "800", letterSpacing: 0.8 }}>AJUSTES</Text>
        <Text style={{ color: "white", fontSize: 20, fontWeight: "800", marginTop: 2 }}>Configuración general</Text>
        <Text style={{ color: "#DBEAFE", marginTop: 6, fontSize: 13 }}>
          Seguridad, accesibilidad, guía de uso y notificaciones.
        </Text>
      </View>

      <View style={{ borderWidth: 1, borderColor: borderCard, borderRadius: 16, padding: 14, backgroundColor: bgCard, ...shadowCard }}>
        <Text style={{ color: palette.text, fontWeight: "800", fontSize: fontSizeBase + 1 }}>Guía rápida</Text>
        <Text style={{ color: palette.textMuted, marginTop: 8, fontSize: fontSizeBase }}>
          1. Inicie sesión con su correo y contraseña.
        </Text>
        <Text style={{ color: palette.textMuted, fontSize: fontSizeBase }}>
          2. Entre a una categoría asignada y seleccione una comparsa.
        </Text>
        <Text style={{ color: palette.textMuted, fontSize: fontSizeBase }}>
          3. Puntúe cada criterio y pulse Enviar evaluación.
        </Text>
      </View>

      <View style={{ borderWidth: 1, borderColor: borderCard, borderRadius: 16, padding: 14, backgroundColor: bgCard, ...shadowCard }}>
        <Text style={{ color: palette.text, fontWeight: "800", fontSize: fontSizeBase + 1 }}>Accesibilidad</Text>
        <SettingRow label="Texto grande" value={a11y.largeText} onValueChange={(v) => onToggleA11y("largeText", v)} />
        <SettingRow label="Alto contraste" value={a11y.highContrast} onValueChange={(v) => onToggleA11y("highContrast", v)} />
        <SettingRow label="Reducir movimiento" value={a11y.reduceMotion} onValueChange={(v) => onToggleA11y("reduceMotion", v)} />
      </View>

      <View style={{ borderWidth: 1, borderColor: borderCard, borderRadius: 16, padding: 14, backgroundColor: bgCard, ...shadowCard }}>
        <Text style={{ color: palette.text, fontWeight: "800", fontSize: fontSizeBase + 1 }}>Seguridad</Text>
        <SettingRow
          label="Desbloqueo biométrico"
          value={biometricLock}
          onValueChange={onToggleBiometric}
        />
      </View>

      <View style={{ borderWidth: 1, borderColor: borderCard, borderRadius: 16, padding: 14, backgroundColor: bgCard, ...shadowCard }}>
        <Text style={{ color: palette.text, fontWeight: "800", fontSize: fontSizeBase + 1 }}>Notificaciones</Text>
        <SettingRow
          label="Activar notificaciones push"
          value={pushEnabled}
          onValueChange={onTogglePush}
        />
        <Text style={{ color: palette.textMuted, marginTop: 8, fontSize: fontSizeBase - 1 }}>
          {pushToken ? `Token: ${pushToken.slice(0, 24)}...` : "Sin token registrado"}
        </Text>
      </View>

      <Pressable
        onPress={() =>
          Alert.alert(
            "Soporte",
            "Si tiene problemas de acceso o evaluación, contacte al equipo técnico del evento."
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
