# NutriPlan

A Persian, right-to-left nutrition planner for Android. Built with Expo Router, React Native and TypeScript.

- **Today** has a persistent register button, a week strip with recorded-day indicators, and expandable meal status rows. It shows the meals and activities for a date and counts calories and protein from recorded portions. Activities can be logged separately or added to the daily schedule and checked off when completed. An unlogged meal can be started from the latest logged meal of the same type, with each portion editable before saving.
- **Plan** organizes meals by day, copies planned portions, reports average nutrition across logged days and total activity minutes, and groups the week’s planned foods in a shopping checklist. Checked items are saved by week and planned quantity.
- **Foods** searches the catalog of 42 foods, saves favorites and lets users enter their own foods. The picker shows recently consumed foods. Household portions convert to grams for storage and nutrition calculations.
- **Settings** edits the daily calorie and protein targets and loads or clears demo records.

## Build the Android APK

Install Node.js, a compatible JDK, and the Android SDK toolchain. With `ANDROID_HOME` configured:

```bash
npm ci
npx expo prebuild --platform android
cd android
./gradlew :app:assembleRelease -PreactNativeArchitectures=arm64-v8a,armeabi-v7a
```

The standalone APK is generated at `android/app/build/outputs/apk/release/app-release.apk`. Expo's generated debug signing is for internal installation. Set up your own release signing for distribution.

For development, use `npm run android`. TypeScript checks run with `npm run typecheck`.

## Data

The first launch includes sample past, current and upcoming days. Load or remove samples in Settings without replacing personal records. Nutrition values, household measures and initial targets are illustrative. Household portions and prepared dishes vary by recipe and serving size. Meals, custom foods, activities, activity schedules and targets are stored on the current device using AsyncStorage. There is no account or cross-device synchronization in this UI build. Supabase setup requires a project and a separate integration.

Activity energy is estimated above rest using the current optional weight and typical adult activity intensity from the [Compendium of Physical Activities](https://pacompendium.com/). For custom activities you can enter active calories from a device. The calorie goal tracks food intake. The optional food-minus-activity total is shown separately.

Food photography comes from Unsplash. Asset references:
[vegetables](https://images.unsplash.com/photo-1512621776951-a57141f2eefd),
[oats image](https://images.unsplash.com/photo-1517673400267-0251440c45dc),
[chicken image](https://images.unsplash.com/photo-1532550907401-a500c9a57435),
[apple image](https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6).
