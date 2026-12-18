const {
  withAndroidManifest,
  withMainApplication,
  withDangerousMod,
  withAppBuildGradle,
} = require('expo/config-plugins')
const fs = require('node:fs')
const path = require('node:path')

module.exports = (config) => {
  withAndroidManifest(config, (mod) => {
    const app = mod.modResults.manifest.application[0]
    const add = (kind, element) => {
      app[kind] = [...(app[kind] || []).filter((x) => x.$['android:name'] !== element.$['android:name']), element]
    }
    const mainActivity = app.activity.find((item) => item.$['android:name'] === '.MainActivity')
    if (mainActivity) {
      const key = 'android.app.shortcuts'
      mainActivity['meta-data'] = [
        ...(mainActivity['meta-data'] || []).filter((item) => item.$['android:name'] !== key),
        { $: { 'android:name': key, 'android:resource': '@xml/nutri_shortcuts' } },
      ]
    }
    add('receiver', {
      $: { 'android:name': '.MealAlarm', 'android:exported': 'false' },
      'intent-filter': [
        {
          action: ['BOOT_COMPLETED', 'TIME_SET', 'TIMEZONE_CHANGED', 'MY_PACKAGE_REPLACED'].map((action) => ({
            $: { 'android:name': 'android.intent.action.' + action },
          })),
        },
      ],
    })
    add('receiver', {
      $: { 'android:name': '.NutriWidget', 'android:exported': 'false', 'android:label': 'ثبت سریع NutriPlan' },
      'intent-filter': [{ action: [{ $: { 'android:name': 'android.appwidget.action.APPWIDGET_UPDATE' } }] }],
      'meta-data': [
        { $: { 'android:name': 'android.appwidget.provider', 'android:resource': '@xml/nutri_widget_info' } },
      ],
    })
    add('activity', {
      $: { 'android:name': '.HealthPrivacy', 'android:exported': 'true' },
      'intent-filter': [
        { action: [{ $: { 'android:name': 'androidx.health.ACTION_SHOW_PERMISSIONS_RATIONALE' } }] },
      ],
    })
    add('activity-alias', {
      $: {
        'android:name': '.ViewHealthPermissionUsage',
        'android:exported': 'true',
        'android:targetActivity': '.HealthPrivacy',
        'android:permission': 'android.permission.START_VIEW_PERMISSION_USAGE',
      },
      'intent-filter': [
        {
          action: [{ $: { 'android:name': 'android.intent.action.VIEW_PERMISSION_USAGE' } }],
          category: [{ $: { 'android:name': 'android.intent.category.HEALTH_PERMISSIONS' } }],
        },
      ],
    })
    add('provider', {
      $: {
        'android:name': '.MealPhotoProvider',
        'android:authorities': 'com.nutriplan.app.meals',
        'android:exported': 'false',
        'android:grantUriPermissions': 'true',
      },
      'meta-data': [
        { $: { 'android:name': 'android.support.FILE_PROVIDER_PATHS', 'android:resource': '@xml/meal_paths' } },
      ],
    })
    return mod
  })
  withMainApplication(config, (mod) => {
    const source = mod.modResults.contents
    const anchor = 'PackageList(this).packages.apply {'
    if (!source.includes(anchor)) throw Error('Cannot register NutriPackage')
    if (!source.includes('add(NutriPackage())'))
      mod.modResults.contents = source.replace(anchor, anchor + '\n              add(NutriPackage())')
    return mod
  })
  withAppBuildGradle(config, (mod) => {
    const dependency = 'implementation files("libs/zxing-core-3.5.4.jar")'
    if (!mod.modResults.contents.includes(dependency)) {
      mod.modResults.contents = mod.modResults.contents.replace(
        'dependencies {',
        'dependencies {\n    ' + dependency,
      )
    }
    return mod
  })
  return withDangerousMod(config, [
    'android',
    async (mod) => {
      const libs = path.join(mod.modRequest.platformProjectRoot, 'app/libs')
      fs.mkdirSync(libs, { recursive: true })
      fs.copyFileSync(path.join(__dirname, 'vendor/zxing-core-3.5.4.jar'), path.join(libs, 'zxing-core-3.5.4.jar'))
      const main = path.join(mod.modRequest.platformProjectRoot, 'app/src/main')
      const java = path.join(main, 'java/com/nutriplan/app')
      fs.mkdirSync(java, { recursive: true })
      fs.mkdirSync(path.join(main, 'res/xml'), { recursive: true })
      fs.writeFileSync(
        path.join(main, 'res/xml/meal_paths.xml'),
        '<paths><cache-path name="camera" path="meal-camera/" /></paths>',
      )
      fs.cpSync(path.join(__dirname, 'resources'), path.join(main, 'res'), { recursive: true })
      for (const file of fs.readdirSync(path.join(__dirname, 'native'))) {
        fs.copyFileSync(path.join(__dirname, 'native', file), path.join(java, file))
      }
      return mod
    },
  ])
}
