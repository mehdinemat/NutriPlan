import Feather from '@expo/vector-icons/Feather'
import type { ComponentProps, ReactNode } from 'react'
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native'

export const colors = {
  background: '#f5f6ef',
  paper: '#fffefa',
  ink: '#20352a',
  muted: '#506459',
  line: '#dce4d9',
  green: '#244d37',
  tint: '#e8eee1',
  lime: '#dbe9c8',
  white: '#ffffff',
}
const fonts = {
  regular: 'Vazirmatn_400Regular',
  medium: 'Vazirmatn_500Medium',
  semibold: 'Vazirmatn_600SemiBold',
  bold: 'Vazirmatn_700Bold',
  extra: 'Vazirmatn_800ExtraBold',
}
export type IconName = ComponentProps<typeof Feather>['name']
export function Icon({ name, size = 20, color = colors.green }: { name: IconName; size?: number; color?: string }) {
  return <Feather name={name} size={size} color={color} accessible={false} />
}

export function Txt({ size = 15, weight = 'regular', color = colors.ink, style, ...props }: ComponentProps<typeof Text> & {
  size?: number
  weight?: keyof typeof fonts
  color?: string
}) {
  return <Text {...props} style={[{ color, fontFamily: fonts[weight], fontSize: size, textAlign: 'right', lineHeight: Math.ceil(size * 1.53) }, style]} />
}

export function Button({ label, onPress, icon, variant = 'primary', disabled }: {
  label: string
  onPress: () => void
  icon?: IconName
  variant?: 'primary' | 'light' | 'outline'
  disabled?: boolean
}) {
  const primary = variant === 'primary'
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [ui.button, { backgroundColor: primary ? colors.green : variant === 'light' ? colors.tint : colors.paper },
        variant === 'outline' && { borderWidth: 1, borderColor: colors.line }, (pressed || disabled) && { opacity: 0.65 }]}>
      {icon && <Icon name={icon} size={17} color={primary ? colors.white : colors.green} />}
      <Txt weight="bold" size={14} color={primary ? colors.white : colors.green} style={{ textAlign: 'center' }}>{label}</Txt>
    </Pressable>
  )
}

export function IconButton({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
    style={({ pressed }) => [ui.iconButton, pressed && { backgroundColor: colors.tint }]}><Icon name={icon} size={19} /></Pressable>
}

export function Field({ label, ...props }: ComponentProps<typeof TextInput> & { label: string }) {
  return <View style={{ gap: 6 }}>
    <Txt size={14} weight="bold">{label}</Txt>
    <TextInput accessibilityLabel={label} placeholderTextColor={colors.muted} {...props} style={[ui.input, props.style]} />
  </View>
}

export function SectionTitle({ title, children }: { title: string; children?: ReactNode }) {
  return <View style={[ui.row, { justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }]}>
    <Txt accessibilityRole="header" size={22} weight="bold">{title}</Txt>{children}
  </View>
}

export const ui = StyleSheet.create({
  row: { flexDirection: 'row-reverse', alignItems: 'center' },
  card: { backgroundColor: colors.paper, borderColor: colors.line, borderWidth: 1, borderRadius: 22 },
  button: { minHeight: 48, paddingVertical: 9, paddingHorizontal: 15, justifyContent: 'center', alignItems: 'center', flexDirection: 'row-reverse', gap: 8, borderRadius: 13 },
  iconButton: { width: 48, height: 48, borderRadius: 14, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.paper },
  input: { paddingHorizontal: 13, paddingVertical: 11, minHeight: 49, fontFamily: fonts.regular, backgroundColor: colors.paper, borderColor: colors.line, borderWidth: 1, borderRadius: 12, fontSize: 16, color: colors.ink, textAlign: 'right' },
})
