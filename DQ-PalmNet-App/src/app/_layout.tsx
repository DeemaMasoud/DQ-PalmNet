
import React from 'react';
import { Stack } from 'expo-router';

export default function RootLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="home" />
      <Stack.Screen name="admin-login" />
      <Stack.Screen name="admin-dashboard" />
      <Stack.Screen name="upload" />
      <Stack.Screen name="results" />
      <Stack.Screen name="admin-results" />
      <Stack.Screen name="prediction-breakdown" />
      <Stack.Screen name="prediction-history" />
      <Stack.Screen name="model-statistics" />
      <Stack.Screen name="admin-settings" />
      <Stack.Screen name="change-password" />
      <Stack.Screen name="details" />
    </Stack>
  );
}
