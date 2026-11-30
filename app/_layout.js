// app/_layout.js — the root of the app (Expo Router).
// Every file in the app/ folder is a screen; this layout puts them in a Stack navigator.
// GestureHandlerRootView is required by the Marquee animation on the home screen.

import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { colors } from '../src/theme';

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.bgTop }}>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          animation: 'slide_from_right',
          contentStyle: { backgroundColor: colors.bgTop },
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="setup" />
        {/* No swipe-back during a game, so it can't be left by accident */}
        <Stack.Screen name="game" options={{ gestureEnabled: false, animation: 'fade' }} />
        <Stack.Screen name="history" />
      </Stack>
    </GestureHandlerRootView>
  );
}
