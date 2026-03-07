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
      <Stack.Screen name="(judge)/admin-tools" options={{ title: "Panel administrativo" }} />
      <Stack.Screen name="(judge)/admin-reports" options={{ title: "Reportes administrativos" }} />
      <Stack.Screen name="(judge)/admin-judge-history" options={{ title: "Historial de jurados" }} />
      <Stack.Screen name="(judge)/voting-progress" options={{ title: "Control de votación" }} />
      <Stack.Screen name="(judge)/tie-breaks" options={{ title: "Desempates presidente" }} />
      <Stack.Screen name="(judge)/settings" options={{ title: "Ajustes" }} />
      <Stack.Screen name="(judge)/category/[categoryId]" options={{ title: "Comparsas asignadas" }} />
      <Stack.Screen name="(judge)/vote/[categoryId]/[troupeId]" options={{ title: "Evaluación" }} />
    </Stack>
  )
}
