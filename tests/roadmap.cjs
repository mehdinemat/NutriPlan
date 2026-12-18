const { chromium } = require('playwright-core')
const assert = require('node:assert/strict')
const url = process.env.APP_URL ?? 'http://127.0.0.1:3000'
const kitchen = process.argv.includes('--kitchen')
;(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--no-sandbox'] })
  const p = await b.newPage({ viewport: { width: 360, height: 800 }, isMobile: true, hasTouch: true })
  p.setDefaultTimeout(7500)
  const errs = []
  p.on('pageerror', (e) => errs.push(e.message))
  const button = (name) => p.getByRole('button', { name, exact: true }).last()
  const click = async (name) => {
    console.log(name)
    await button(name).click()
  }
  const tab = async (name) => p.getByRole('tab', { name, exact: true }).last().click()
  const field = (name, value) => p.getByLabel(name, { exact: true }).last().fill(value)
  const state = (demo = false) =>
    p.evaluate((key) => JSON.parse(localStorage.getItem(key)), demo ? 'nutriplan.demo' : 'nutriplan.v1')
  try {
    await p.goto(url)
    await click('دیدن نمونه')
    await p.getByText('محیط آزمایشی', { exact: true }).waitFor()
    const fixture = await state(true)
    assert(fixture.entries.length > 30)
    await click('آب مصرفی')
    await click('افزودن یک لیوان')
    await click('انجام شد')
    await click('خروج از نمونه')
    assert.equal((await state()).entries.length, 0)
    assert.deepEqual((await state()).water, {})
    await click('اهداف و تنظیمات')
    await click('دیدن نمونه')
    await p.getByText('محیط آزمایشی', { exact: true }).waitFor()
    await button('صبحانه، ثبت شد').click()
    await click('ذخیره به‌عنوان وعدهٔ همیشگی')
    await field('نام وعدهٔ همیشگی', 'وعدهٔ تست')
    await click('ذخیرهٔ وعدهٔ همیشگی')
    const before = (await state(true)).entries.length
    await click('ثبت سریع')
    await click('وعده‌های همیشگی')
    await click('وعدهٔ تست')
    await click('ثبت این وعده')
    await click('برگردان')
    assert.equal((await state(true)).entries.length, before)
    if (kitchen) {
      await tab('غذاها')
      await click('بارکد محصول')
      await field('شمارهٔ بارکد', '۶۲۶۰۰۰۰۰۰۰۰۰۲')
      await click('جستجوی بارکد')
      await p.getByRole('dialog').getByText('عدس بسته‌بندی آزمایشی', { exact: true }).waitFor()
      await click('بستن')
      await click('دستورهای من')
      await click('دستور تازه')
      await field('نام دستور', 'برنج تست')
      await click('افزودن ماده اولیه یا روغن')
      await field('نام غذا', 'برنج خام')
      await click('برنج خام')
      await field('برنج خام (گرم)', '۴۰۰')
      await field('وزن نهایی پخته (گرم، اختیاری)', '۱۰۰۰')
      await click('ذخیرهٔ دستور')
      const saved = (await state(true)).customFoods.find((x) => x.name === 'برنج تست')
      assert.equal(saved.kcal, 146)
      await click('بستن')
      await click('برنج تست')
      await click('برنامه‌ریزی')
      await click('شام')
      await field('مقدار (گرم)', '۲۵۰')
      await click('افزودن به برنامه')
      await tab('برنامه')
      await click('لیست خرید')
      await click('موجودی برنج خام')
      await field('در خانه دارم (گرم)', '۵۰')
      await click('ذخیرهٔ موجودی')
      assert.equal((await state(true)).kitchen.pantry['raw-rice'], 50)
      await click('وعده‌ها')
      await click('پیشنهاد شام هفته')
      await field('سقف بودجه هفته (تومان)', '۲۰۰۰۰۰۰')
      await click('ساخت گزینه‌های هفته')
      await click('ثبت گزینهٔ ۱')
      assert((await state(true)).entries.filter((x) => x.meal === 'dinner' && x.planned).length >= 7)
      await tab('غذاها')
      await click('برنج تست')
      await click('پیمانه‌های من')
      await field('نام پیمانه', 'کفگیر من')
      await field('وزن یک پیمانه (گرم)', '۱۲۰')
      await click('ذخیرهٔ پیمانه')
      await click('بستن')
      await click('کفگیر من')
      await field('مقدار (کفگیر من)', '۱٫۵')
      await click('ثبت در صبحانه')
      assert.equal((await state(true)).entries.at(-1).eaten, 180)
    }
    await click('خروج از نمونه')
    assert.equal((await state()).entries.length, 0)
    const old = {
      ...fixture,
      entries: [
        ...fixture.entries,
        { id: 'my-old-lunch', date: fixture.entries[0].date, meal: 'lunch', foodId: 'rice', eaten: 123 },
      ],
      activities: [
        ...fixture.activities,
        { id: 'my-walk', routineId: 'sample-v3-walk', date: fixture.entries[0].date, type: 'walk', minutes: 30 },
      ],
      water: { [fixture.entries[0].date]: 4 },
      kcalGoal: 2345,
    }
    delete old.kitchen
    delete old.simple
    delete old.templates
    await p.evaluate((value) => {
      localStorage.setItem('nutriplan.v1', JSON.stringify(value))
      localStorage.removeItem('nutriplan.mode')
    }, old)
    await p.reload()
    await click('شروع با اطلاعات خودم')
    const migrated = await state()
    assert.deepEqual(
      migrated.entries.map((e) => e.id),
      ['my-old-lunch'],
    )
    assert.equal(migrated.kcalGoal, 2345)
    assert.deepEqual(migrated.water, old.water)
    assert.deepEqual(migrated.sampleWater, {})
    if (kitchen)
      assert.deepEqual(
        migrated.activities.map((item) => [item.id, item.routineId]),
        [['my-walk', undefined]],
      )
    assert.deepEqual(errs, [])
    console.log(
      'PASS migration, demo isolation, templates' +
        (kitchen ? ', recipes, barcode lookup, shopping, dinner suggestions and measures' : ''),
    )
  } catch (e) {
    console.error(e)
    process.exitCode = 1
  } finally {
    await b.close()
  }
})()
