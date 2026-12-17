import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { dateText, type meals } from './model'
import { colors, Icon, IconButton, Txt, ui, type IconName } from './ui'

type Meal = (typeof meals)[number]

export function RegisterSheet({ date, repeatable, allowActivity, onFood, onActivity, onRepeat, onClose }: {
  date: Date
  repeatable: readonly Meal[]
  allowActivity: boolean
  onFood: () => void
  onActivity: () => void
  onRepeat: (meal: Meal) => void
  onClose: () => void
}) {
  return <Modal visible transparent animationType="fade" onRequestClose={onClose}>
    <View style={styles.overlay}>
      <Pressable onPress={onClose} accessible={false} style={styles.scrim} />
      <View accessibilityViewIsModal style={[ui.card, styles.sheet]}>
        <View style={[ui.row, { justifyContent: 'space-between', gap: 8 }]}>
          <View style={{ flex: 1 }}>
            <Txt size={23} weight="bold" accessibilityRole="header">ثبت روزانه</Txt>
            <Txt size={14} color={colors.muted}>{dateText(date, { weekday: 'long', month: 'long', day: 'numeric' })}</Txt>
          </View>
          <IconButton icon="x" label="بستن" onPress={onClose} />
        </View>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 8 }}>
          <RegisterOption icon="coffee" label="ثبت غذا" onPress={onFood} />
          {allowActivity && <RegisterOption icon="activity" label="ثبت فعالیت" onPress={onActivity} />}
          {repeatable.length > 0 && <Txt size={14} color={colors.muted} style={{ marginTop: 6 }}>تکرار وعده</Txt>}
          {repeatable.map(meal => <RegisterOption key={meal.id} icon={meal.icon} label={`تکرار آخرین ${meal.label}`} onPress={() => onRepeat(meal)} />)}
        </ScrollView>
      </View>
    </View>
  </Modal>
}

function RegisterOption({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
    style={({ pressed }) => [ui.row, styles.option, pressed && { opacity: 0.65 }]}>
    <Icon name={icon} />
    <Txt style={{ flex: 1 }} weight="bold">{label}</Txt>
    <Icon name="chevron-left" size={17} />
  </Pressable>
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end', alignItems: 'center', padding: 10 },
  scrim: { ...StyleSheet.absoluteFillObject, backgroundColor: '#142d21a6' },
  sheet: { width: '100%', maxWidth: 480, maxHeight: '90%', padding: 16, gap: 11 },
  option: { paddingHorizontal: 13, paddingVertical: 9, minHeight: 50, gap: 10, borderRadius: 12, backgroundColor: colors.tint },
})
