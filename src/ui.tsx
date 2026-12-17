import Feather from '@expo/vector-icons/Feather'
import { createContext, useContext, useMemo, type ComponentProps, type ReactNode } from 'react'
import {
  Modal,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useColorScheme,
  View,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { usePlan } from './store'

const light = {
  background: '#f7f9f6',
  paper: '#ffffff',
  ink: '#152e27',
  muted: '#5f736b',
  green: '#10785c',
  line: '#e4ebe5',
  tint: '#e4f4eb',
  sea: '#e3f2ff',
  sun: '#ffeddb',
  error: '#ab3326',
  white: '#fff',
  pine: '#103f34',
  lime: '#c5f681',
}
const dark = {
  ...light,
  background: '#0e1e1b',
  paper: '#192f2a',
  ink: '#f2faf6',
  muted: '#b0c5bf',
  green: '#8ce5b5',
  line: '#2c463d',
  tint: '#22473d',
  sea: '#183649',
  sun: '#412f25',
  error: '#ffa09a',
}
export const fonts = {
  regular: 'Vazirmatn_400Regular',
  medium: 'Vazirmatn_500Medium',
  semibold: 'Vazirmatn_600SemiBold',
  bold: 'Vazirmatn_700Bold',
  extra: 'Vazirmatn_800ExtraBold',
}
const row = { flexDirection: 'row-reverse', alignItems: 'center' } as const
const center = { alignItems: 'center', justifyContent: 'center' } as const
function design(colors: typeof light) {
  const ui = StyleSheet.create({
    row,
    center,
    between: { ...row, justifyContent: 'space-between', gap: 8 },
    card: { backgroundColor: colors.paper, borderRadius: 22 },
    button: {
      ...row,
      ...center,
      minHeight: 52,
      paddingVertical: 9,
      paddingHorizontal: 14,
      gap: 8,
      borderRadius: 17,
    },
    iconButton: { ...center, width: 44, height: 44, borderRadius: 22, backgroundColor: colors.paper },
    input: {
      paddingHorizontal: 14,
      paddingVertical: 10,
      minHeight: 50,
      fontFamily: fonts.medium,
      backgroundColor: colors.paper,
      borderColor: colors.line,
      borderWidth: 1,
      borderRadius: 16,
      fontSize: 16,
      color: colors.ink,
      textAlign: 'right',
    },
    line: {
      ...row,
      minHeight: 80,
      paddingVertical: 10,
      gap: 10,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderColor: colors.line,
    },
  })
  return { colors, ui, isDark: colors === dark }
}
const themes = { light: design(light), dark: design(dark) }
const ThemeContext = createContext(themes.light)
export const useUI = () => useContext(ThemeContext)
export function ThemeProvider({ children }: { children: ReactNode }) {
  const { plan } = usePlan()
  const system = useColorScheme()
  const value = themes[plan.theme === 'system' ? (system ?? 'light') : plan.theme]
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}
export type IconName = ComponentProps<typeof Feather>['name']
export function Icon({ name, size = 20, color }: { name: IconName; size?: number; color?: string }) {
  const { colors } = useUI()
  return <Feather name={name} size={size} color={color ?? colors.green} accessible={false} aria-hidden />
}
export function Txt({
  size = 15,
  weight = 'medium',
  color,
  style,
  ...props
}: ComponentProps<typeof Text> & {
  size?: number
  weight?: keyof typeof fonts
  color?: string
}) {
  const { colors } = useUI()
  return (
    <Text
      {...props}
      style={[
        {
          color: color ?? colors.ink,
          fontFamily: fonts[weight],
          fontSize: size,
          textAlign: 'right',
          lineHeight: Math.ceil(size * 1.52),
          includeFontPadding: false,
        },
        style,
      ]}
    />
  )
}
export function Hint({ children }: { children: ReactNode }) {
  const { colors } = useUI()
  return (
    <Txt size={13} color={colors.muted}>
      {children}
    </Txt>
  )
}
export function Button({
  label,
  onPress,
  icon,
  variant = 'primary',
  disabled,
}: {
  label: string
  onPress: () => void
  icon?: IconName
  variant?: 'primary' | 'light' | 'outline'
  disabled?: boolean
}) {
  const { colors, ui } = useUI()
  const primary = variant === 'primary'
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        ui.button,
        { backgroundColor: primary ? colors.pine : variant === 'light' ? colors.tint : colors.paper },
        variant === 'outline' && { borderWidth: 1, borderColor: colors.line },
        (pressed || disabled) && { opacity: 0.6 },
      ]}
    >
      {icon && <Icon name={icon} size={19} color={primary ? colors.white : colors.green} />}
      <Txt
        weight="bold"
        size={15}
        color={primary ? colors.white : colors.green}
        style={{ textAlign: 'center', flexShrink: 1 }}
      >
        {label}
      </Txt>
    </Pressable>
  )
}
export function IconButton({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  const { ui, colors } = useUI()
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [ui.iconButton, pressed && { backgroundColor: colors.tint }]}
    >
      <Icon name={icon} size={21} color={colors.ink} />
    </Pressable>
  )
}
export function Field({ label, ...props }: ComponentProps<typeof TextInput> & { label: string }) {
  const { ui, colors } = useUI()
  return (
    <View style={{ gap: 5, flexShrink: 1 }}>
      <Txt size={14} weight="bold">
        {label}
      </Txt>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.muted}
        {...props}
        style={[ui.input, props.style]}
      />
    </View>
  )
}
export function SectionTitle({ title, children }: { title: string; children?: ReactNode }) {
  const { ui } = useUI()
  return (
    <View style={[ui.between, { flexWrap: 'wrap', minHeight: 44 }]}>
      <Txt accessibilityRole="header" size={18} weight="extra">
        {title}
      </Txt>
      {children}
    </View>
  )
}
export function Segments({
  labels,
  value,
  select,
}: {
  labels: string[]
  value: number
  select: (index: number) => void
}) {
  const { colors, ui } = useUI()
  return (
    <View style={[ui.row, { backgroundColor: colors.line, borderRadius: 17, padding: 4 }]}>
      {labels.map((label, i) => (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={label}
          key={label}
          onPress={() => select(i)}
          accessibilityState={{ selected: i === value }}
          style={[
            ui.center,
            {
              flex: 1,
              minHeight: 44,
              borderRadius: 13,
              backgroundColor: i === value ? colors.paper : 'transparent',
            },
          ]}
        >
          <Txt
            weight={value === i ? 'bold' : 'medium'}
            size={labels.length > 3 ? 13 : 14}
            color={value === i ? colors.green : colors.ink}
          >
            {label}
          </Txt>
        </Pressable>
      ))}
    </View>
  )
}
export function Sheet({
  title,
  onClose,
  children,
  footer,
}: {
  title: string
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
}) {
  const { colors, ui } = useUI()
  const { bottom } = useSafeAreaInsets()
  const swipe = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) => g.dy > 10 && Math.abs(g.dx) < 30,
        onPanResponderRelease: (_, g) => {
          if (g.dy > 50) onClose()
        },
      }),
    [onClose],
  )
  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end', direction: 'ltr' }}>
        <Pressable
          accessible={false}
          onPress={onClose}
          style={[StyleSheet.absoluteFill, { backgroundColor: '#06191473' }]}
        />
        <View
          accessibilityViewIsModal
          style={{
            width: '100%',
            maxWidth: 530,
            maxHeight: '95%',
            backgroundColor: colors.background,
            borderTopLeftRadius: 30,
            borderTopRightRadius: 30,
            paddingHorizontal: 18,
            paddingBottom: Math.max(bottom, 16),
            gap: 12,
          }}
        >
          <View {...swipe.panHandlers}>
            <View
              style={{
                alignSelf: 'center',
                width: 42,
                height: 5,
                borderRadius: 5,
                marginTop: 10,
                marginBottom: 6,
                backgroundColor: colors.line,
              }}
            />
            <View style={ui.between}>
              <Txt accessibilityRole="header" size={21} weight="extra" style={{ flex: 1 }}>
                {title}
              </Txt>
              <IconButton icon="x" label="بستن" onPress={onClose} />
            </View>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 12, paddingBottom: 4 }}>
            {children}
          </ScrollView>
          {footer}
        </View>
      </View>
    </Modal>
  )
}
