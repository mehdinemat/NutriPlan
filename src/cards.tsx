import { Image, Pressable, useWindowDimensions, View } from 'react-native'
import { addDays, dateKey, dateText, num, weekOf, type Entry, type Food, type totals } from './model'
import { usePlan } from './store'
import { Hint, Icon, IconButton, Txt, useUI } from './ui'

export function FoodImage({ food, size = 54, uri }: { food?: Food; size?: number; uri?: string }) {
  const { ui, colors } = useUI()
  const dimensions = { width: size, height: size, borderRadius: 17 }
  const source = uri ? { uri } : food?.photo
  if (source)
    return <Image source={source} style={dimensions} resizeMethod="resize" accessibilityIgnoresInvertColors />
  return (
    <View style={[dimensions, ui.center, { backgroundColor: colors.tint }]}>
      <Icon name="coffee" />
    </View>
  )
}

function Ring({ value, size }: { value: number; size: number }) {
  const { ui, colors } = useUI()
  const half = size / 2
  const degrees = Math.max(0, Math.min(value, 100)) * 3.6
  const circle = { width: size, height: size, borderRadius: half, borderWidth: 10, borderColor: '#346257' }
  return (
    <View style={[ui.center, { width: size, height: size }]}>
      <View style={[circle, { position: 'absolute' }]} />
      {[0, 1].map((side) => {
        const angle = Math.max(0, Math.min(180, degrees - 180 * side))
        return (
          <View
            key={side}
            style={{
              position: 'absolute',
              top: 0,
              left: side ? 0 : half,
              width: half,
              height: size,
              overflow: 'hidden',
            }}
          >
            <View
              style={{ width: size, height: size, left: side ? 0 : -half, transform: [{ rotate: angle + 'deg' }] }}
            >
              <View style={{ width: half, height: size, left: side ? half : 0, overflow: 'hidden' }}>
                <View style={[circle, { left: side ? -half : 0, borderColor: colors.lime }]} />
              </View>
            </View>
          </View>
        )
      })}
      {degrees > 0 &&
        [0, degrees].map((deg, i) => (
          <View
            key={i}
            style={[
              ui.center,
              { position: 'absolute', width: size, height: size, transform: [{ rotate: deg + 'deg' }] },
            ]}
          >
            <View
              style={[
                ui.center,
                {
                  position: 'absolute',
                  top: 0,
                  width: 10,
                  height: 10,
                  borderRadius: 5,
                  backgroundColor: colors.lime,
                },
              ]}
            >
              {i === 1 && <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: colors.pine }} />}
            </View>
          </View>
        ))}
      <Image source={require('../assets/studio/flame.png')} style={{ width: 26, height: 26 }} />
      <Txt color="white" weight="extra" size={21}>
        {num(Math.round(value))}٪
      </Txt>
    </View>
  )
}

export function Summary({
  data,
  onPress,
  compactDetails,
}: {
  data: ReturnType<typeof totals>
  onPress: () => void
  compactDetails?: boolean
}) {
  const { plan } = usePlan()
  const { colors, ui } = useUI()
  const compact = useWindowDimensions().width < 366
  const left = Math.round(plan.kcalGoal - data.kcal)
  const values = [data.protein, data.carbs, data.fat]
  const goals = [plan.proteinGoal, (plan.kcalGoal * 0.5) / 4, (plan.kcalGoal * 0.3) / 9]
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={{
        borderRadius: 26,
        overflow: 'hidden',
        backgroundColor: colors.pine,
        padding: compact ? 15 : 19,
        gap: 16,
      }}
    >
      <Image
        source={require('../assets/studio/waves.png')}
        style={{ position: 'absolute', width: '55%', height: '75%', top: 0, left: 0 }}
        resizeMode="stretch"
      />
      <View style={ui.between}>
        <View style={{ flex: 1 }}>
          <Txt color="white">{left >= 0 ? 'کالری باقی‌مانده' : 'کالری بالاتر از هدف'}</Txt>
          <Txt weight="extra" size={compact ? 37 : 43} color="white" style={{ lineHeight: 57 }}>
            {num(Math.abs(left))}
          </Txt>
          <Txt size={13} color="#d4e6df">
            {num(Math.round(data.kcal))} از {num(plan.kcalGoal)} کیلوکالری
          </Txt>
        </View>
        <Ring value={(data.kcal * 100) / plan.kcalGoal} size={compact ? 98 : 116} />
      </View>
      {!compactDetails && (
        <View
          style={[
            ui.row,
            { gap: compact ? 9 : 17, borderTopWidth: 1, borderTopColor: '#ffffff29', paddingTop: 13 },
          ]}
        >
          {['پروتئین', 'کربوهیدرات', 'چربی'].map((label, i) => (
            <View key={label} style={{ flex: 1 }}>
              <Txt color="#d4e6df" size={13}>
                {label}
              </Txt>
              <Txt color="white" weight="bold">
                {data.incomplete && i > 0 ? 'نامشخص' : num(Math.round(values[i])) + ' گرم'}
              </Txt>
              <View
                style={{
                  height: 5,
                  borderRadius: 4,
                  marginTop: 8,
                  backgroundColor: '#386257',
                  alignItems: 'flex-end',
                }}
              >
                <View
                  style={{
                    width: `${data.incomplete && i > 0 ? 0 : Math.min(100, (values[i] * 100) / goals[i])}%`,
                    backgroundColor: ['#bcf283', '#ffc184', '#acbeff'][i],
                    height: 5,
                    borderRadius: 4,
                  }}
                />
              </View>
            </View>
          ))}
        </View>
      )}
    </Pressable>
  )
}

export const glass = require('../assets/studio/glass.png')
export function Metric({ water, value, onPress }: { water?: boolean; value: number; onPress: () => void }) {
  const { colors, ui } = useUI()
  const compact = useWindowDimensions().width < 376
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={water ? 'آب مصرفی' : 'فعالیت روزانه'}
      onPress={onPress}
      style={[
        ui.row,
        {
          flex: 1,
          minHeight: 88,
          borderRadius: 22,
          gap: compact ? 4 : 8,
          padding: compact ? 8 : 12,
          backgroundColor: water ? colors.sea : colors.sun,
        },
      ]}
    >
      <Image
        source={water ? glass : require('../assets/studio/shoe.png')}
        style={{ width: compact ? 38 : 50, height: 56 }}
        resizeMode="contain"
      />
      <View style={{ flex: 1 }}>
        <Txt weight="bold">{water ? 'آب' : 'فعالیت'}</Txt>
        <Txt size={12}>
          {num(value)} {water ? 'از ۸ لیوان' : 'دقیقه'}
        </Txt>
      </View>
      <View
        style={[
          ui.center,
          {
            position: 'absolute',
            left: 6,
            top: 6,
            borderRadius: 14,
            width: 24,
            height: 24,
            backgroundColor: '#ffffff91',
          },
        ]}
      >
        <Icon name="plus" color="#14372d" size={17} />
      </View>
    </Pressable>
  )
}

export function Week({
  date,
  onChange,
  entries,
}: {
  date: Date
  onChange: (day: Date) => void
  entries: Entry[]
}) {
  const { ui } = useUI()
  return (
    <View style={{ gap: 10 }}>
      <View style={ui.between}>
        <Txt weight="bold">{dateText(date, { month: 'long', year: 'numeric' })}</Txt>
        <WeekArrows date={date} onChange={onChange} />
      </View>
      <WeekDays
        date={date}
        onChange={onChange}
        marked={(key) => entries.some((e) => e.date === key && e.planned !== undefined)}
      />
    </View>
  )
}

export function WeekArrows({ date, onChange }: { date: Date; onChange: (day: Date) => void }) {
  const { ui } = useUI()
  return (
    <View style={[ui.row, { gap: 6 }]}>
      <IconButton icon="chevron-right" label="هفتهٔ قبل" onPress={() => onChange(addDays(date, -7))} />
      <IconButton icon="chevron-left" label="هفتهٔ بعد" onPress={() => onChange(addDays(date, 7))} />
    </View>
  )
}
export function WeekDays({
  date,
  onChange,
  marked,
}: {
  date: Date
  onChange: (day: Date) => void
  marked: (key: string) => boolean
}) {
  const { ui, colors } = useUI()
  return (
    <View style={[ui.row, { gap: 2, marginHorizontal: -4 }]}>
      {weekOf(date).map((day) => {
        const key = dateKey(day),
          selected = key === dateKey(date),
          dot = marked(key)
        return (
          <Pressable
            key={key}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            accessibilityLabel={
              dateText(day, { weekday: 'long', month: 'long', day: 'numeric' }) + (dot ? '، دارای ثبت' : '')
            }
            onPress={() => onChange(day)}
            style={[
              ui.center,
              {
                flex: 1,
                minHeight: 66,
                borderRadius: 19,
                backgroundColor: selected ? colors.pine : 'transparent',
                gap: 1,
              },
            ]}
          >
            <Txt size={12} color={selected ? 'white' : colors.muted}>
              {['ی', 'د', 'س', 'چ', 'پ', 'ج', 'ش'][day.getDay()]}
            </Txt>
            <Txt size={17} weight="bold" color={selected ? 'white' : colors.ink}>
              {dateText(day, { day: 'numeric' })}
            </Txt>
            <View
              style={{
                width: 5,
                height: 5,
                borderRadius: 3,
                backgroundColor: dot ? (selected ? colors.lime : '#56b28a') : 'transparent',
              }}
            />
          </Pressable>
        )
      })}
    </View>
  )
}

export function MealRow({
  entry,
  food,
  action,
  label,
}: {
  entry: Entry
  food: Food
  action: () => void
  label: string
}) {
  const { ui, colors } = useUI()
  const grams = entry.eaten ?? entry.planned ?? 0
  return (
    <Pressable
      onPress={action}
      accessibilityRole="button"
      accessibilityLabel={food.name + '، ' + label}
      style={ui.line}
    >
      <FoodImage food={food} uri={entry.photoUri} />
      <View style={{ flex: 1 }}>
        <Txt weight="bold">{food.name}</Txt>
        <Hint>
          {num(food.virtualPortions ? grams / 100 : grams)} {food.virtualPortions ? 'سهم' : 'گرم'} ·{' '}
          {num(Math.round((grams * (entry.nutrition?.kcal ?? food.kcal)) / 100))} کیلوکالری
        </Hint>
        {entry.eaten !== undefined && entry.planned !== undefined && entry.eaten !== entry.planned && (
          <Hint>برنامه {num(entry.planned)} گرم</Hint>
        )}
      </View>
      <Txt weight="bold" color={colors.green} size={13}>
        {label}
      </Txt>
    </Pressable>
  )
}
