import { Vazirmatn_400Regular, Vazirmatn_500Medium, Vazirmatn_600SemiBold, Vazirmatn_700Bold, Vazirmatn_800ExtraBold, useFonts } from '@expo-google-fonts/vazirmatn'
import Feather from '@expo/vector-icons/Feather'
import { Slot } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { PlanProvider } from '../src/store'

export default function Layout() {
  const [loaded, error] = useFonts({
    Vazirmatn_400Regular, Vazirmatn_500Medium, Vazirmatn_600SemiBold, Vazirmatn_700Bold, Vazirmatn_800ExtraBold,
    ...Feather.font,
  })
  if (!loaded && !error) return null

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <PlanProvider><Slot /></PlanProvider>
    </SafeAreaProvider>
  )
}
