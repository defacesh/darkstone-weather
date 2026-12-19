# Darkstone Weather

Darkstone Weather is a clean, mobile-first weather app built with Expo and React Native.

## Features
- Current weather, hourly forecast, and 7-day forecast
- City search across Turkey (name/district/plate code)
- Day/night aware interface
- Dark and light theme
- Turkish-first UI

## Tech
- Expo (React Native)
- Open-Meteo / MET Norway weather data

## Development
```bash
npm install
npx expo start
```

## Build (Android)
```bash
npx expo prebuild --platform android
cd android && ./gradlew assembleRelease
```

## License
MIT
