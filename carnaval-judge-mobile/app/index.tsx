import { useAuth } from "@/src/auth/useAuth"
import { getBoolPreference, PREF_KEYS } from "@/src/settings/preferences"
import * as LocalAuthentication from "expo-local-authentication"
import { Redirect } from "expo-router"
import { useEffect, useState } from "react"
import { ActivityIndicator, View } from "react-native"

export default function Index() {
  const { loading, isAuthed } = useAuth()
  const [checkingBiometric, setCheckingBiometric] = useState(true)
  const [biometricOk, setBiometricOk] = useState(false)

  useEffect(() => {
    ;(async () => {
      if (loading) return
      if (!isAuthed) {
        setBiometricOk(false)
        setCheckingBiometric(false)
        return
      }

      const enabled = await getBoolPreference(PREF_KEYS.biometricLock)
      if (!enabled) {
        setBiometricOk(true)
        setCheckingBiometric(false)
        return
      }

      const auth = await LocalAuthentication.authenticateAsync({
        promptMessage: "Validar identidad",
        fallbackLabel: "Usar código",
      })
      setBiometricOk(auth.success)
      setCheckingBiometric(false)
    })()
  }, [loading, isAuthed])

  if (loading || checkingBiometric) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator />
      </View>
    )
  }

  if (!isAuthed) return <Redirect href="/(auth)/login" />
  return biometricOk ? <Redirect href="/(judge)/home" /> : <Redirect href="/(auth)/login" />
}
