const { chromium } = require('playwright-core'),
  assert = require('node:assert/strict')
;(async () => {
  let b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium' })
  let p = await b.newPage({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true })
  let errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('response', (r) => {
    if (r.status() >= 400) console.log(r.status(), r.url())
  })
  p.setDefaultTimeout(10000)
  let storageKey = 'nutriplan.demo'
  const state = () => p.evaluate((key) => JSON.parse(localStorage.getItem(key)), storageKey)
  const button = (n) => p.getByRole('button', { name: n, exact: true }).last()
  const click = async (n) => {
    console.log('>', n)
    await button(n).click()
  }
  const tab = (n) => p.getByRole('tab', { name: n, exact: true }).last().click()
  const fill = (n, v) => p.getByLabel(n, { exact: true }).last().fill(v)
  const ok = async () => {
    await p.waitForTimeout(300)
    assert.deepEqual(errors, [])
    return state()
  }
  try {
    await p.goto(process.env.APP_URL || 'http://127.0.0.1:3000/')
    await click('دیدن نمونه')
    await button('ثبت سریع').waitFor()
    const old = await ok(),
      today = old.entries.find((e) => e.foodId === 'bowl').date
    assert.equal(old.sampleWater[today], 5)
    await click('آب مصرفی')
    await click('افزودن یک لیوان')
    await click('انجام شد')
    assert.equal((await ok()).water[today], 6)
    await click('ثبت سریع')
    await click('فعالیت')
    await click('شنا')
    await click('۲۰ دقیقه')
    await click('ذخیرهٔ فعالیت')
    const swim = (await ok()).activities.at(-1)
    assert.equal(swim.minutes, 20)
    assert.equal(swim.type, 'swim')
    await click('ثبت سریع')
    await click('تکرار یک وعده قبلی')
    await click('تکرار آخرین شام')
    await click('ثبت این وعده')
    assert.ok((await ok()).entries.some((e) => e.meal === 'dinner' && e.date === today && e.eaten))
    await click('ثبت سریع')
    await click('ثبت غذا')
    await fill('نام غذا', 'برنج')
    await click('برنج پخته')
    await click('کفگیر')
    await fill('مقدار (کفگیر)', '۱٫۵')
    await click('ناهار')
    await click('ثبت در ناهار')
    assert.equal((await ok()).entries.at(-1).eaten, 150)
    await click('ناهار، ثبت شد')
    await click('برنج پخته، ویرایش مصرف')
    await fill('مقدار (گرم)', '170')
    await click('ذخیره')
    assert.equal((await ok()).entries.at(-1).eaten, 170)
    await tab('غذاها')
    await fill('جست‌وجوی غذا', 'قورمه سبزی')
    await click('افزودن خورش قورمه‌سبزی به محبوب‌ها')
    await click('محبوب‌ها')
    await click('خورش قورمه‌سبزی')
    await click('برنامه‌ریزی')
    await click('شام')
    await click('افزودن به برنامه')
    assert.equal((await ok()).entries.at(-1).planned, 120)
    await tab('برنامه')
    await click('لیست خرید')
    const check = p.getByRole('checkbox').first()
    await check.click()
    assert.ok(Object.keys((await ok()).shoppingChecks).length)
    await click('وعده‌ها')
    await click('کپی برنامهٔ روز')
    await click('کپی برنامه')
    assert.ok((await ok()).entries.length > old.entries.length + 4)
    await tab('گزارش')
    await click('فعالیت')
    await click('آب')
    await click('پروتئین')
    await click('نمایش روز')
    await click('اهداف و تنظیمات')
    await fill('نام', 'آرمان')
    await fill('وزن (کیلوگرم، اختیاری)', '۷۵')
    await click('تاریک')
    await click('ذخیره')
    await p.reload()
    await button('ثبت سریع').waitFor()
    let s = await ok()
    assert.equal(s.name, 'آرمان')
    assert.equal(s.weightKg, 75)
    assert.equal(s.theme, 'dark')
    assert.equal(s.water[today], 6)
    await click('خروج از نمونه')
    storageKey = 'nutriplan.v1'
    s = await ok()
    assert.equal(s.demo, false)
    assert.deepEqual(s.water, {})
    assert.equal(s.entries.length, 0)
    console.log('core passed')
    let legacy = {
      entries: [{ date: today, foodId: 'mine', id: 'custom-old', meal: 'breakfast', eaten: 123, planned: 70 }],
      customFoods: [{ id: 'mine', name: 'غذای قدیمی', kcal: 100, protein: 7, category: 'سفارشی' }],
      kcalGoal: 2100,
      proteinGoal: 80,
      demo: false,
      favoriteFoodIds: ['mine'],
      weightKg: 75,
      routines: [{ type: 'walk', minutes: 30, id: 'old-routine', startsOn: today }],
      activities: [Object.fromEntries(Object.entries(swim).filter(([key]) => key !== 'weightAtLog'))],
      shoppingChecks: { a: { mine: 120 } },
    }
    await p.evaluate((data) => localStorage.setItem('nutriplan.v1', JSON.stringify(data)), legacy)
    await p.reload()
    await button('ثبت سریع').waitFor()
    s = await ok()
    for (const key in legacy) if (key !== 'activities') assert.deepEqual(s[key], legacy[key])
    assert.deepEqual(s.activities, [{ ...legacy.activities[0], weightAtLog: legacy.weightKg }])
    assert.deepEqual(s.water, {})
    assert.equal(s.theme, 'system')
    await click('ثبت انجام پیاده‌روی')
    assert.equal((await ok()).activities.at(-1).routineId, 'old-routine')
    await click('ثبت سریع')
    await click('عکس غذا')
    await click('ادامه بدون عکس')
    await click('غذای قدیمی')
    await click('ثبت در صبحانه')
    assert.equal((await ok()).entries.at(-1).foodId, 'mine')
    console.log('migration passed')
  } catch (e) {
    console.error(e)
    console.log((await p.locator('body').innerText()).slice(-900), errors)
    process.exitCode = 1
  }
  await b.close()
})()
