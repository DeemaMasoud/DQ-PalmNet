
import React from 'react';
import { Image, Pressable, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';

export default function BackButton() {
  const router = useRouter();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Go back"
      onPress={() => router.back()}
      style={({ pressed }) => [
        styles.button,
        pressed && { opacity: 0.75 },
      ]}
    >
      <Image
        source={require('../../assets/images/back.png')}
        style={styles.icon}
        resizeMode="contain"
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 63,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#65A472',
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: {
    width: 30,
    height: 30,
  },
});
