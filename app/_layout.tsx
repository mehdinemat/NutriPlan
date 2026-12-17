import {
  Vazirmatn_400Regular,
  Vazirmatn_500Medium,
  Vazirmatn_600SemiBold,
  Vazirmatn_700Bold,
  Vazirmatn_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/vazirmatn'
import Feather from '@expo/vector-icons/Feather'
import { Slot } from 'expo-router'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { ThemeProvider } from '../src/ui'
import { PlanProvider } from '../src/store'

export default function Layout() {
  const [loaded, error] = useFonts({
    Vazirmatn_400Regular,
    Vazirmatn_500Medium,
    Vazirmatn_600SemiBold,
    Vazirmatn_700Bold,
    Vazirmatn_800ExtraBold,
    ...Feather.font,
  })
  if (!loaded && !error) return null

  return (
    <SafeAreaProvider>
      <PlanProvider>
        <ThemeProvider>
          <Slot />
        </ThemeProvider>
      </PlanProvider>
    </SafeAreaProvider>
  )
}
