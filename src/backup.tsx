import { useState } from 'react'
import { Switch, View } from 'react-native'
import { native } from './device'
import { blankPlan, num, type Plan } from './model'
import { clearSamples } from './samples'
import { usePlan } from './store'
import { Button, Field, Hint, Sheet, Txt, useUI } from './ui'

function readPlan(value: unknown): Plan {
  if (!value || typeof value !== 'object') throw Error('ساختار فایل پشتیبان معتبر نیست.')
  const data = value as Plan
  const numbers = [data.kcalGoal, data.proteinGoal]
  if (
    !numbers.every((x) => Number.isFinite(x) && x > 0) ||
    !['light', 'dark', 'system'].includes(data.theme) ||
    !Array.isArray(data.entries) ||
    !Array.isArray(data.customFoods) ||
    !Array.isArray(data.activities) ||
    !Array.isArray(data.routines) ||
    !Array.isArray(data.favoriteFoodIds) ||
    !data.water ||
    !data.shoppingChecks ||
    data.entries.some(
      (e) =>
        !e ||
        typeof e.id !== 'string' ||
        typeof e.foodId !== 'string' ||
        !/^\d{4}-\d{2}-\d{2}$/.test(e.date) ||
        !['breakfast', 'lunch', 'snack', 'dinner'].includes(e.meal) ||
        [e.eaten, e.planned].some((g) => g !== undefined && (!Number.isFinite(g) || g <= 0)),
    )
  ) {
    throw Error('ساختار فایل پشتیبان معتبر نیست.')
  }
  if (
    data.kitchen &&
    (!Array.isArray(data.kitchen.recipes) ||
      !data.kitchen.measures ||
      !data.kitchen.pantry ||
      !data.kitchen.prices ||
      !Array.isArray(data.kitchen.locked))
  )
    throw Error('اطلاعات آشپزخانه معتبر نیست.')
  if (data.templates && (!Array.isArray(data.templates) || data.templates.some((t) => !Array.isArray(t.items))))
    throw Error('اطلاعات وعده‌های همیشگی معتبر نیست.')
  return clearSamples({ ...blankPlan, ...data, reminders: blankPlan.reminders })
}

export function BackupSheet({ onClose }: { onClose: () => void }) {
  const { plan, replacePersonal, revertPersonal } = usePlan()
  const { colors, ui } = useUI()
  const [password, setPassword] = useState('')
  const [photos, setPhotos] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [preview, setPreview] = useState<{ created: number; entries: number; photoBytes: number }>()
  async function run(task: () => Promise<void>) {
    if (busy) return
    setMessage('')
    setBusy(true)
    try {
      await task()
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'عملیات پشتیبان انجام نشد.')
    } finally {
      setBusy(false)
    }
  }
  async function choose(exporting: boolean) {
    if (!native) throw Error('انتقال فایل در نسخهٔ اندروید در دسترس است.')
    if (password.length < 8) throw Error('گذرواژه باید حداقل ۸ نویسه داشته باشد.')
    setPreview(undefined)
    try {
      if (exporting) {
        const result = await native.exportBackup(JSON.stringify(plan), password, photos)
        if (result) {
          setMessage('فایل رمزگذاری‌شده ذخیره شد.')
          setPassword('')
        }
        return
      }
      const result = await native.openBackup(password)
      if (!result) return
      const summary = JSON.parse(result)
      const imported = readPlan(summary.plan)
      setPreview({ created: summary.created, entries: imported.entries.length, photoBytes: summary.photoBytes })
      setPassword('')
    } catch {
      throw Error('فایل، گذرواژه، دسترسی ذخیره‌سازی یا حجم عکس‌ها را بررسی کنید.')
    }
  }
  return (
    <Sheet
      title="پشتیبان و انتقال اطلاعات"
      onClose={() => {
        if (!busy) onClose()
      }}
    >
      <Hint>
        فایل پشتیبان را در محل دلخواه ذخیره کنید و گذرواژه‌اش را نگه دارید. پس از انتقال، یادآورها را روی گوشی مقصد
        تنظیم کنید.
      </Hint>
      <Field
        label="گذرواژهٔ فایل"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoCapitalize="none"
        maxLength={128}
      />
      <View style={ui.between}>
        <Txt>همراه با عکس وعده‌ها</Txt>
        <Switch accessibilityLabel="همراه با عکس وعده‌ها" value={photos} onValueChange={setPhotos} />
      </View>
      <Button label="ذخیرهٔ فایل پشتیبان" disabled={busy} onPress={() => run(() => choose(true))} />
      <Button
        label="انتخاب فایل برای بازیابی"
        variant="light"
        disabled={busy}
        onPress={() => run(() => choose(false))}
      />
      {preview && (
        <>
          <Txt weight="bold">فایل {new Date(preview.created).toLocaleDateString('fa-IR')}</Txt>
          <Hint>
            {num(preview.entries)} ردیف وعده · {num(preview.photoBytes / 1024 / 1024)} مگابایت عکس
          </Hint>
          <Hint>داده‌های فعلی جایگزین می‌شوند و یک نسخهٔ بازگشت در همین گوشی ذخیره می‌شود.</Hint>
          <Button
            label="تأیید جایگزینی اطلاعات"
            disabled={busy}
            onPress={() =>
              run(async () => {
                const restored = readPlan(JSON.parse(await native!.restoreBackup()))
                await replacePersonal({ ...restored, reminders: plan.reminders })
                setPreview(undefined)
                setMessage('اطلاعات بازیابی شدند.')
              })
            }
          />
        </>
      )}
      <Button
        label="برگرداندن اطلاعات پیش از بازیابی"
        variant="outline"
        disabled={busy}
        onPress={() =>
          run(async () => {
            await revertPersonal()
            setPreview(undefined)
            setMessage('نسخهٔ قبلی برگشت.')
          })
        }
      />
      {!!message && (
        <Txt accessibilityLiveRegion="polite" color={colors.green}>
          {message}
        </Txt>
      )}
    </Sheet>
  )
}
