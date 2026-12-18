import { useState } from 'react'
import { Image, Pressable, View } from 'react-native'
import { dateText, num, waterFor, type meals } from './model'
import { discard, pulse, takePhoto } from './device'
import { usePlan } from './store'
import { glass } from './cards'
import { Button, Hint, Icon, IconButton, Sheet, Txt, useUI, type IconName } from './ui'

type Meal = (typeof meals)[number]
export function RegisterSheet({
  date,
  repeatable,
  allowActivity,
  onTemplates,
  onFood,
  onCamera,
  onWater,
  onActivity,
  onRepeat,
  onClose,
}: {
  date: Date
  repeatable: readonly Meal[]
  allowActivity: boolean
  onTemplates?: () => void
  onFood: () => void
  onCamera: () => void
  onWater: () => void
  onActivity: () => void
  onRepeat: (m: Meal) => void
  onClose: () => void
}) {
  const [repeat, setRepeat] = useState(false)
  const { ui, colors } = useUI()
  const options: [string, IconName, string, () => void][] = [
    [allowActivity ? 'ثبت غذا' : 'افزودن به برنامه', 'coffee', colors.tint, onFood],
    ['عکس غذا', 'camera', colors.tint, onCamera],
    ['فعالیت', 'activity', colors.sun, onActivity],
    ['آب', 'droplet', colors.sea, onWater],
  ]
  return (
    <Sheet title={repeat ? 'تکرار وعده' : 'ثبت سریع'} onClose={onClose}>
      <Hint>{dateText(date, { weekday: 'long', day: 'numeric', month: 'long' })}</Hint>
      {repeat ? (
        repeatable.map((m) => (
          <Button
            key={m.id}
            label={'تکرار آخرین ' + m.label}
            icon={m.icon}
            variant="light"
            onPress={() => onRepeat(m)}
          />
        ))
      ) : (
        <>
          <View style={[ui.row, { gap: 12, flexWrap: 'wrap', alignItems: 'stretch' }]}>
            {options.slice(0, allowActivity ? 4 : 2).map(([label, icon, color, action]) => (
              <Pressable
                key={label}
                accessibilityRole="button"
                accessibilityLabel={label}
                onPress={action}
                style={[ui.card, { padding: 16, flexBasis: '45%', flexGrow: 1, gap: 10, alignItems: 'flex-end' }]}
              >
                <View style={[ui.center, { width: 54, height: 54, borderRadius: 17, backgroundColor: color }]}>
                  <Icon name={icon} size={26} color={colors.ink} />
                </View>
                <Txt weight="bold" size={16}>
                  {label}
                </Txt>
              </Pressable>
            ))}
          </View>
          {onTemplates && <Button label="وعده‌های همیشگی" variant="light" onPress={onTemplates} />}
          {allowActivity && repeatable.length > 0 && (
            <Button label="تکرار یک وعده قبلی" icon="rotate-ccw" variant="light" onPress={() => setRepeat(true)} />
          )}
        </>
      )}
    </Sheet>
  )
}

export function WaterSheet({ day, onClose }: { day: string; onClose: () => void }) {
  const { plan, setPlan } = usePlan()
  const { ui, colors } = useUI()
  const water = waterFor(plan, day)
  function change(n: number) {
    pulse()
    setPlan((p) => ({ ...p, water: { ...p.water, [day]: Math.max(0, waterFor(p, day) + n) } }))
  }
  return (
    <Sheet title="آب مصرفی" onClose={onClose}>
      <View style={[ui.row, ui.center, { gap: 12 }]}>
        <Image source={glass} style={{ width: 82, height: 94 }} />
        <View>
          <Txt weight="extra" size={20}>
            {num(water * 250)} میلی‌لیتر
          </Txt>
          <Hint>هر لیوان ۲۵۰ میلی‌لیتر</Hint>
        </View>
      </View>
      <View style={[ui.row, { gap: 6 }]}>
        {Array.from({ length: 8 }, (_, i) => (
          <View
            key={i}
            style={{ flex: 1, height: 10, borderRadius: 6, backgroundColor: water > i ? '#3997eb' : colors.line }}
          />
        ))}
      </View>
      <View style={[ui.between, ui.card, { padding: 16 }]}>
        <IconButton label="افزودن یک لیوان" icon="plus" onPress={() => change(1)} />
        <View style={ui.center}>
          <Txt size={30} weight="extra">
            {num(water)}
          </Txt>
          <Hint>لیوان از هدف ۸ لیوان</Hint>
        </View>
        <IconButton label="کم کردن یک لیوان" icon="minus" onPress={() => change(-1)} />
      </View>
      <Button label="انجام شد" icon="check" onPress={onClose} />
    </Sheet>
  )
}

export function CameraSheet({ onClose, onSelect }: { onClose: () => void; onSelect: (uri?: string) => void }) {
  const [uri, setUri] = useState<string>()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const { colors } = useUI()
  async function capture() {
    setBusy(true)
    try {
      const photo = await takePhoto()
      if (photo) {
        discard(uri)
        setUri(photo)
        setError('')
      }
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <Sheet
      title="عکس غذا"
      onClose={() => {
        discard(uri)
        onClose()
      }}
    >
      <Image
        source={uri ? { uri } : require('../assets/foods/bowl.jpg')}
        resizeMethod="resize"
        style={{ width: '100%', height: 200, borderRadius: 22 }}
      />
      <Hint>
        {uri
          ? 'عکس در گوشی ذخیره می‌شود. غذا و مقدارش را انتخاب کنید.'
          : 'عکس نمونه است. نام و مقدار غذا را خودتان انتخاب می‌کنید.'}
      </Hint>
      {!!error && <Txt color={colors.error}>{error}</Txt>}
      <Button label={uri ? 'گرفتن عکس جدید' : 'باز کردن دوربین'} icon="camera" disabled={busy} onPress={capture} />
      <Button
        label={uri ? 'انتخاب غذا برای این عکس' : 'ادامه بدون عکس'}
        icon="coffee"
        variant="light"
        disabled={busy}
        onPress={() => onSelect(uri)}
      />
    </Sheet>
  )
}
