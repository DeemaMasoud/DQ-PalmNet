
import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  StatusBar,
  KeyboardAvoidingView,
  ScrollView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { fetch } from 'expo/fetch';
import {
  API_BASE_URL,
  saveAdminSession,
  type AdminLoginResponse,
} from '../lib/admin-session';

export default function AdminLoginScreen() {
  const router = useRouter();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const handleLogin = async () => {
    if (loggingIn) return;

    setError('');

    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail || !password) {
      setError('Please enter your email and password.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    setLoggingIn(true);

    try {
      const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: cleanEmail,
          password,
        }),
      });

      if (!response.ok) {
        let message = 'Unable to log in.';

        try {
          const data = await response.json();

          if (typeof data.detail === 'string') {
            message = data.detail;
          }
        } catch {
        }

        throw new Error(message);
      }

      const data = (await response.json()) as AdminLoginResponse;

      if (
        typeof data.access_token !== 'string' ||
        !data.access_token
      ) {
        throw new Error('The server did not return a valid session.');
      }

      await saveAdminSession(data.access_token);

      setPassword('');

      router.replace('/admin-dashboard');
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Unable to log in.';

      if (
        message.includes('Network request failed') ||
        message.includes('Failed to fetch')
      ) {
        setError(
          'Cannot connect to the server. Check your Wi-Fi and make sure FastAPI is running.'
        );
      } else {
        setError(message);
      }
    } finally {
      setLoggingIn(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />

      <KeyboardAvoidingView
        style={styles.keyboardContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.formSection}>
            <Text style={styles.title}>Login as Admin</Text>

            <Text style={styles.subtitle}>
              Access administrator features
            </Text>

            <View style={styles.inputContainer}>
              <Ionicons
                name="mail-outline"
                size={25}
                color="#1C5528"
              />

              <TextInput
                style={styles.input}
                placeholder="Email"
                placeholderTextColor="#1C5528"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="email"
                textContentType="username"
                editable={!loggingIn}
              />
            </View>

            <View style={styles.inputContainer}>
              <Ionicons
                name="lock-closed-outline"
                size={25}
                color="#1C5528"
              />

              <TextInput
                style={styles.input}
                placeholder="Password"
                placeholderTextColor="#1C5528"
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="current-password"
                textContentType="password"
                editable={!loggingIn}
                onSubmitEditing={handleLogin}
              />

              <Pressable
                onPress={() => setShowPassword(!showPassword)}
                accessibilityLabel={
                  showPassword ? 'Hide password' : 'Show password'
                }
              >
                <Ionicons
                  name={
                    showPassword ? 'eye-outline' : 'eye-off-outline'
                  }
                  size={26}
                  color="#78977E"
                />
              </Pressable>
            </View>

            {error ? (
              <Text style={styles.errorText}>{error}</Text>
            ) : null}
          </View>

          <View style={styles.buttonSection}>
            <Pressable
              style={({ pressed }) => [
                styles.loginButton,
                pressed && styles.pressed,
                loggingIn && styles.disabled,
              ]}
              onPress={handleLogin}
              disabled={loggingIn}
            >
              {loggingIn ? (
                <ActivityIndicator
                  color="#FFFFFF"
                  size="small"
                />
              ) : (
                <Ionicons
                  name="log-in-outline"
                  size={30}
                  color="#FFFFFF"
                />
              )}

              <Text style={styles.buttonText}>
                {loggingIn ? 'Logging in...' : 'Login'}
              </Text>
            </Pressable>

            <Pressable
              style={({ pressed }) => [
                styles.homeButton,
                pressed && styles.pressed,
              ]}
              onPress={() => router.replace('/home')}
              disabled={loggingIn}
            >
              <Ionicons
                name="home"
                size={29}
                color="#FFFFFF"
              />

              <Text style={styles.buttonText}>
                Back to Home
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FFEF',
  },

  keyboardContainer: {
    flex: 1,
  },

  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 22,
    paddingTop: 115,
    paddingBottom: 75,
  },

  formSection: {
    width: '100%',
    alignItems: 'center',
  },

  title: {
    fontSize: 32,
    fontWeight: '500',
    color: '#0D4318',
    textAlign: 'center',
  },

  subtitle: {
    fontSize: 16,
    color: '#1C5528',
    marginTop: 8,
    marginBottom: 13,
    textAlign: 'center',
  },

  inputContainer: {
    width: '100%',
    height: 55,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D9D9D9',
    borderRadius: 13,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 15,
    marginBottom: 14,
    gap: 13,
  },

  input: {
    flex: 1,
    height: '100%',
    fontSize: 16,
    color: '#0D4318',
  },

  errorText: {
    color: '#B42318',
    fontSize: 13,
    alignSelf: 'flex-start',
    marginTop: 3,
    lineHeight: 18,
  },

  buttonSection: {
    width: '100%',
    marginTop: 'auto',
    gap: 25,
  },

  loginButton: {
    width: '94%',
    alignSelf: 'center',
    height: 65,
    backgroundColor: '#65A472',
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },

  homeButton: {
    width: '94%',
    alignSelf: 'center',
    height: 55,
    backgroundColor: '#408A4F',
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
  },

  buttonText: {
    fontSize: 23,
    fontWeight: '400',
    color: '#FFFFFF',
  },

  pressed: {
    opacity: 0.8,
  },

  disabled: {
    opacity: 0.65,
  },
});
