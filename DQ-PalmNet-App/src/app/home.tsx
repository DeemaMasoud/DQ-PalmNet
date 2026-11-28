
import React from 'react';
import {
  View,
  Text,
  Image,
  Pressable,
  StyleSheet,
  StatusBar,
} from 'react-native';
import { useRouter } from 'expo-router';

export default function HomeScreen() {
  const router = useRouter();

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.header}>
        <Image
          source={require('../../assets/images/tropical-leaves.png')}
          style={styles.logo}
          resizeMode="contain"
        />

        <Text style={styles.title}>DQ-PalmNet</Text>

        <Text style={styles.description}>
          Detect date palm leaf diseases using AI.
          {'\n'}Capture or upload an image to get started.
        </Text>
      </View>
      <Image
        source={require('../../assets/images/palm.png')}
        style={styles.leftLeaves}
        resizeMode="contain"
      />

      <Image
        source={require('../../assets/images/palm.png')}
        style={styles.rightLeaves}
        resizeMode="contain"
      />
      <View style={styles.buttonsContainer}>
        <Pressable
          style={({ pressed }) => [
            styles.startButton,
            pressed && styles.buttonPressed,
          ]}
          onPress={() => router.push('/upload')}
        >
          <Image
            source={require('../../assets/images/play.png')}
            style={styles.playIcon}
            resizeMode="contain"
          />

          <Text style={styles.buttonText}>Start</Text>
        </Pressable>

        <Pressable
          style={({ pressed }) => [
            styles.adminButton,
            pressed && styles.buttonPressed,
          ]}
          onPress={() => router.push('/admin-login')}
        >
          <Image
            source={require('../../assets/images/admin-panel.png')}
            style={styles.adminIcon}
            resizeMode="contain"
          />

          <Text style={styles.adminButtonText}>
            Login as Admin
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FFEF',
    overflow: 'hidden',
  },

  header: {
    position: 'absolute',
    top: '13%',
    width: '100%',
    alignItems: 'center',
    paddingHorizontal: 25,
    zIndex: 2,
  },

  logo: {
    width: 53,
    height: 53,
  },

  title: {
    fontSize: 30,
    fontWeight: '500',
    color: '#0D4318',
    marginTop: 2,
  },

  description: {
    color: '#0D4318',
    fontSize: 15,
    textAlign: 'center',
    lineHeight: 23,
    marginTop: 12,
  },

  leftLeaves: {
    position: 'absolute',
    width: 290,
    height: 290,
    top: '31%',
    left: -90,
    opacity: 0.55,
    tintColor: '#8ABB94',
  },

  rightLeaves: {
    position: 'absolute',
    width: 245,
    height: 245,
    bottom: -55,
    right: -85,
    opacity: 0.55,
    tintColor: '#8ABB94',
    transform: [{ rotate: '185deg' }],
  },

  buttonsContainer: {
    position: 'absolute',
    top: '63%',
    width: '100%',
    alignItems: 'center',
    gap: 18,
    zIndex: 3,
  },

  startButton: {
    width: 215,
    height: 63,
    backgroundColor: '#65A576',
    borderRadius: 15,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },

  adminButton: {
    width: 253,
    height: 63,
    backgroundColor: '#626D85',
    borderRadius: 15,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 5,
    shadowColor: '#000000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.16,
    shadowRadius: 5,
  },

  buttonPressed: {
    opacity: 0.8,
  },

  playIcon: {
    width: 36,
    height: 36,
  },

  adminIcon: {
    width: 37,
    height: 37,
    marginRight: 5,
  },

  buttonText: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '400',
    marginLeft: 3,
  },

  adminButtonText: {
    color: '#FFFFFF',
    fontSize: 23,
    fontWeight: '400',
  },
});
