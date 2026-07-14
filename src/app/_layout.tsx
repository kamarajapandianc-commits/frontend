import React from 'react';
import { Stack } from 'expo-router';
import { AppProvider } from '../context/AppContext';
import { StatusBar } from 'expo-status-bar';

export default function RootLayout() {
  return (
    <AppProvider>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="login" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="property/details" />
        <Stack.Screen name="property/add" />
        <Stack.Screen name="property/identify" />
        <Stack.Screen name="bills/payment" />
        <Stack.Screen name="bills/receipt" />
      </Stack>
    </AppProvider>
  );
}
