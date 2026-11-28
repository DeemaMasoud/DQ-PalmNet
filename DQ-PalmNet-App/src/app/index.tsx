
import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  Image,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';

export default function SplashScreen() {
  const router = useRouter();

  const slideAnim = useRef(new Animated.Value(110)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animation = Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 1100,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 750,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
    ]);

    animation.start();

    const timeout = setTimeout(() => {
      router.replace('/home');
    }, 2600);

    return () => {
      clearTimeout(timeout);
      animation.stop();
    };
  }, [slideAnim, fadeAnim, router]);

  return (
    <View style={styles.container}>
      <View style={styles.revealWindow}>
        <Animated.View
          style={[
            styles.content,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          <Image
            source={require('../../assets/images/tropical-leaves.png')}
            style={styles.logo}
            resizeMode="contain"
          />
          <Text style={styles.title}>DQ-PalmNet</Text>
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FFEF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  revealWindow: {
    width: '100%',
    height: 145,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  content: {
    alignItems: 'center',
  },
  logo: {
    width: 53,
    height: 53,
    marginBottom: 3,
  },
  title: {
    fontSize: 30,
    fontWeight: '500',
    color: '#0D4318',
  },
});
