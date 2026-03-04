import { Stack } from "expo-router"
import { palette } from "@/src/ui/theme"

export default function RootLayout() {
  return (
    <Stack
      screenOptions={{
        headerTitleAlign: "center",
        headerStyle: { backgroundColor: palette.primary },
        headerTintColor: "#fff",
        headerTitleStyle: { fontWeight: "700" },
        contentStyle: { backgroundColor: palette.bg },
      }}
    >
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="(auth)/login" options={{ title: "Ingreso Jurado" }} />
      <Stack.Screen name="(judge)/home" options={{ title: "Mis categorías" }} />
      <Stack.Screen name="(judge)/category/[categoryId]" options={{ title: "Comparsas asignadas" }} />
      <Stack.Screen name="(judge)/vote/[categoryId]/[troupeId]" options={{ title: "Evaluación" }} />
    </Stack>
  )
}
