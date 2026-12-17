# NutriPlan

A Persian, right-to-left nutrition planner for Android. Built with Expo Router, React Native and TypeScript.

## Studio design in the Android app

- **Today** shows the recorded food energy, a ring for the percentage of the calorie target, macro estimates, water and activity. Tap a day or swipe horizontally to change dates. Open a meal to review, edit or repeat it.
- **Quick add** opens from every tab. Capture a meal photo with the Android camera, then choose its food and amount manually. Water is counted in 250 mL glasses. Activities support daily repetition, a custom name and optional measured active calories.
- **Plan** supports meal planning, copying a day's plan and a shareable shopping checklist. Checked quantities are stored by food and week. The list sums prepared dishes and foods, without splitting recipes into ingredients.
- **Report** shows interactive weekly columns for food calories, protein, activity and water. Averages use days with records for the selected metric. Tap a column to review a date. Sharing opens the Android share sheet with text for the week.
- **Foods** includes 45 foods, Persian search, favorites, household portions, recent picks and user-defined foods.
- **Profile** opens from the avatar. Set your display name, goals, weight, appearance and optional local meal reminders. To try the Studio sample menu on an existing installation, reload samples here. Reloading replaces sample records and retains personal records.

## Build the Android APK

Install Node.js, a compatible JDK, and the Android SDK toolchain. With `ANDROID_HOME` configured:

```bash
npm ci
npx expo prebuild --platform android
cd android
./gradlew :app:assembleRelease -PreactNativeArchitectures=arm64-v8a,armeabi-v7a
```

The standalone APK is generated at `android/app/build/outputs/apk/release/app-release.apk`. Expo's generated debug signing is for internal installation. Set up your own release signing for distribution.

The Expo config plugin in `plugins/withNutri.js` registers the Kotlin bridge, FileProvider and meal notification receiver during Android prebuild. The native features require the Android build. For development, use `npm run android`. TypeScript checks run with `npm run typecheck`.

## UI regression checks

The optional Playwright check exercises the React Native web renderer at phone width, including loading a previous storage schema. It requires Chromium and `playwright-core`. Run `npm run build:web`, start `npm run preview:web` and run `node tests/android-layout.cjs` in another terminal. Override `APP_URL` and `CHROMIUM` for a different server or browser executable. Verify the camera, haptics, sharing and notification delivery separately on Android.

## Data

The first launch includes sample past, current and upcoming days. Load or remove samples in Settings without replacing personal records. Nutrition values, household measures and initial targets are illustrative. Household portions and prepared dishes vary by recipe and serving size. Meals, custom foods, activities, activity schedules and targets are stored on the current device using AsyncStorage. There is no account or cross-device synchronization. Updates retain the existing `nutriplan.v1` storage key. New fields start with safe defaults. App-owned meal photos are private files on the device. Only their paths are stored in AsyncStorage. Android app backup is disabled. Uninstalling the app removes its local data.

Reminder times are local, opt-in and inexact. Android may defer notifications when conserving battery. Reboot and clock changes reschedule reminders. No exact alarm permission is required.

Macronutrient values are illustrative. Protein uses the saved goal. Carbohydrate and fat bars use reference fractions of 50% and 30% of target energy. Entries with missing custom food macros display incomplete values as unknown.

Activity energy is estimated above rest using the current optional weight and typical adult activity intensity from the [Compendium of Physical Activities](https://pacompendium.com/). For custom activities you can enter active calories from a device. The calorie goal tracks food intake. The optional food-minus-activity total is shown separately.

Food photography comes from Unsplash. Asset references:
[vegetables](https://images.unsplash.com/photo-1512621776951-a57141f2eefd),
[oats image](https://images.unsplash.com/photo-1517673400267-0251440c45dc),
[chicken image](https://images.unsplash.com/photo-1532550907401-a500c9a57435),
[apple image](https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6),
[bowl](https://images.unsplash.com/photo-1546069901-ba9599a7e63c),
[toast](https://images.unsplash.com/photo-1525351484163-7529414344d8),
[pasta](https://images.unsplash.com/photo-1473093295043-cdd812d0e601),
[demo avatar](https://images.unsplash.com/photo-1494790108377-be9c29b29330).
