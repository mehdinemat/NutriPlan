import type { ActivityType } from './activity-model'
import { NativeModules, PermissionsAndroid, Platform, Share } from 'react-native'

export type HealthSession = { id: string; source: string; type: ActivityType; startedAt: number; endedAt: number }
const exercisePermission = 'android.permission.health.READ_EXERCISE' as Parameters<
  typeof PermissionsAndroid.request
>[0]

export const native = NativeModules.NutriDevice as
  | undefined
  | {
      widgetWater(): Promise<Record<string, number>>
      reminderSnapshot(eaten: string[], quietStart: number, quietEnd: number): void
      healthAvailable(): Promise<boolean>
      exerciseSessions(start: number, end: number): Promise<HealthSession[]>
      scanBarcode(): Promise<string | null>
      exportBackup(state: string, password: string, photos: boolean): Promise<string | null>
      openBackup(password: string): Promise<string | null>
      restoreBackup(): Promise<string>
      camera(): Promise<string | null>
      discard(uri: string): void
      pulse(): void
      reminders(times: number[]): Promise<boolean>
    }

export const pulse = () => native?.pulse()
export const discard = (photo?: string) => {
  if (photo) native?.discard(photo)
}

export async function takePhoto() {
  if (!native) throw new Error('عکس غذا در نسخهٔ اندروید در دسترس است.')
  try {
    return await native.camera()
  } catch {
    throw new Error('دوربین در دسترس نیست یا عکس ذخیره نشد.')
  }
}

export async function share(message: string) {
  if (Platform.OS === 'web' && !navigator.share) {
    await navigator.clipboard.writeText(message)
    return 'متن کپی شد.'
  }
  await Share.share({ message })
  return ''
}

export async function schedule(times: number[]) {
  if (!native) throw new Error('یادآور در نسخهٔ اندروید در دسترس است.')
  if (times.some((t) => t >= 0) && Number(Platform.Version) >= 33) {
    const permission = PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS
    if ((await PermissionsAndroid.request(permission)) !== 'granted')
      throw new Error('برای یادآوری، مجوز اعلان را در تنظیمات گوشی فعال کنید.')
  }
  try {
    await native.reminders(times)
  } catch {
    throw new Error('یادآور ذخیره نشد. مجوز اعلان و کانال یادآور وعده‌ها را بررسی کنید.')
  }
}

export async function readExercise(start: Date, end: Date) {
  if (!native || !(await native.healthAvailable()))
    throw Error('این اتصال به Health Connect داخلی اندروید ۱۴ یا جدیدتر نیاز دارد.')
  const granted =
    (await PermissionsAndroid.check(exercisePermission)) ||
    (await PermissionsAndroid.request(exercisePermission)) === 'granted'
  if (!granted) throw Error('برای دریافت ورزش‌ها، مجوز خواندن جلسهٔ ورزش را در Health Connect فعال کنید.')
  try {
    return await native.exerciseSessions(start.getTime(), end.getTime())
  } catch {
    throw Error('جلسه‌ها دریافت نشدند. دسترسی Health Connect را بررسی کنید.')
  }
}
