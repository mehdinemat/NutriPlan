import { NativeModules, PermissionsAndroid, Platform, Share } from 'react-native'

export const native = NativeModules.NutriDevice as
  | undefined
  | {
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
