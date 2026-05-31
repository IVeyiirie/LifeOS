# Life OS — Mobile App

React Native / Expo app for Life OS. Communicates with the web backend via REST API.

## Quick Start

```bash
# Start the dev server
cd mobile
npx expo start

# Run on Android
npx expo run:android

# Run on iOS
npx expo run:ios
```

## Building a Signed APK (no Google Play)

```bash
# 1. Install EAS CLI (if not already installed)
npm install -g eas-cli

# 2. Log in to Expo (free account needed)
eas login

# 3. Build APK locally
cd mobile
eas build --platform android --profile preview --local

# 4. The APK will be in the builds/ directory
# Install directly on your Android device
```

### Alternative: Development APK

```bash
# Quick development build with no Expo account needed
cd mobile
npx expo run:android --variant release
```

## Architecture

- **Navigation**: Bottom tabs (Notes, Capture, Habits, Review) with stack screens
- **API**: REST client at `src/services/api/` — communicates with the web backend
- **Theme**: Dark theme at `src/theme/index.ts`
- **Shared Types**: `../packages/shared/` — `@lifeos/shared`
