const { chromium } = require('playwright-core')
const assert = require('node:assert/strict')

;(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium' })
  const page = await browser.newPage({ viewport: { width: 360, height: 800 }, isMobile: true, hasTouch: true })
  page.setDefaultTimeout(9000)
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.clock.setFixedTime(new Date('2026-12-23T12:00:00'))
  const today = '2026-12-23'
  const seed = {
    name: 'کاربر',
    kcalGoal: 2100,
    proteinGoal: 90,
    weightKg: 70,
    demo: false,
    activities: [{ id: 'old-walk', type: 'walk', minutes: 30, date: '2026-12-22' }],
    entries: [
      { id: 'm1', foodId: 'sangak', meal: 'breakfast', eaten: 50, date: '2026-12-22' },
      { id: 'm2', foodId: 'sangak', meal: 'breakfast', eaten: 50, date: today },
    ],
  }
  const url = process.env.APP_URL || 'http://127.0.0.1:3000'
  const click = (name) => page.getByRole('button', { name, exact: true }).last().click()
  const tab = (name) => page.getByRole('tab', { name, exact: true }).click()
  const field = (name, value) => page.getByLabel(name, { exact: true }).last().fill(value)
  const state = () => page.evaluate(() => JSON.parse(localStorage.getItem('nutriplan.v1')))
  try {
    await page.goto(url)
    await page.evaluate((data) => {
      localStorage.setItem('nutriplan.v1', JSON.stringify(data))
      localStorage.setItem('nutriplan.mode', 'personal')
    }, seed)
    await page.reload()
    await tab('گزارش')
    await click('روند وزن')
    await field('وزن (کیلوگرم)', '۷۲٫۵')
    await click('ذخیرهٔ وزن')
    await page.getByText('اندازه‌گیری ذخیره شد.', { exact: true }).waitFor()
    await page.getByRole('switch', { name: 'پنهان کردن عدد وزن' }).click()
    let personal = await state()
    assert.equal(personal.weights[today], 72.5)
    assert.equal(personal.hideWeight, true)
    assert.equal(personal.activities[0].weightAtLog, 70)
    await click('بستن')
    await click('ذخیره به‌عنوان وعدهٔ همیشگی')
    await click('ثبت سریع')
    await click('وعده‌های همیشگی')
    await click('صبحانه این هفته')
    await click('ثبت این وعده')
    assert.equal((await state()).reviewUses, 1)
    await click('برگردان')
    assert.equal((await state()).entries.length, 2)
    await tab('امروز')
    await click('اهداف و تنظیمات')
    await page.getByRole('switch', { name: 'ساعت سکوت' }).click()
    await field('شروع ساعت سکوت', '۲۳:۰۰')
    await field('پایان ساعت سکوت', '۰۶:۳۰')
    await click('ذخیره')
    assert.deepEqual((await state()).quietHours, [1380, 390])
    await page.goto(url + '/?quick=templates')
    await page.getByRole('dialog').getByText('وعده‌های همیشگی', { exact: true }).waitFor()
    await click('بستن')
    await page.goto(url + '/?quick=water')
    await page.getByRole('dialog').getByText('آب مصرفی', { exact: true }).waitFor()
    await click('بستن')
    await click('دریافت ورزش از Health Connect')
    await click('خواندن جلسه‌های این روز')
    await page.getByText(/اندروید ۱۴ یا جدیدتر/).waitFor()
    await click('بستن')
    await click('اهداف و تنظیمات')
    await click('دیدن نمونه')
    await tab('گزارش')
    await click('روند وزن')
    await page.getByText(/دایرهٔ پر اندازه‌گیری/).waitFor()
    assert.deepEqual(errors, [])
    console.log('PASS wellness UI, weight migration, review template, quiet hours, shortcuts and sample trend')
  } finally {
    await browser.close()
  }
})().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
