
import React, { useState } from 'react';

import {
  View,
  Text,
  Image,
  TextInput,
  Pressable,
  ScrollView,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
} from 'react-native';

import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { fetch } from 'expo/fetch';

import BackButton from '../components/BackButton';

import {
  API_BASE_URL,
  getAdminToken,
  clearAdminSession,
} from '../lib/admin-session';

const COLORS = {
  background: '#F9FFEF',
  text: '#0D4318',
  iconBackground: '#D2ECC7',
  white: '#FFFFFF',
  border: '#D9D9D9',
  eye: '#78977E',
};

type PasswordFieldProps = {
  placeholder: string;
  value: string;
  onChangeText: (text: string) => void;
  visible: boolean;
  onToggleVisibility: () => void;
  editable: boolean;
  autoComplete: 'current-password' | 'new-password';
};

function PasswordField({
  placeholder,
  value,
  onChangeText,
  visible,
  onToggleVisibility,
  editable,
  autoComplete,
}: PasswordFieldProps) {
  return (
    <View style={styles.inputContainer}>
      <Image
        source={require('../../assets/images/padlock.png')}
        style={styles.inputLock}
        resizeMode="contain"
      />

      <TextInput
        style={styles.input}
        placeholder={placeholder}
        placeholderTextColor={COLORS.text}
        value={value}
        onChangeText={onChangeText}
        secureTextEntry={!visible}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete={autoComplete}
        editable={editable}
      />

      <Pressable
        onPress={onToggleVisibility}
        accessibilityRole="button"
        accessibilityLabel={
          visible ? 'Hide password' : 'Show password'
        }
        hitSlop={10}
      >
        <Ionicons
          name={visible ? 'eye-outline' : 'eye-off-outline'}
          size={28}
          color={COLORS.eye}
        />
      </Pressable>
    </View>
  );
}

export default function ChangePasswordScreen() {
  const router = useRouter();

  const [currentPassword, setCurrentPassword] =
    useState('');
  const [newPassword, setNewPassword] =
    useState('');
  const [confirmPassword, setConfirmPassword] =
    useState('');

  const [showCurrent, setShowCurrent] =
    useState(false);
  const [showNew, setShowNew] =
    useState(false);
  const [showConfirm, setShowConfirm] =
    useState(false);

  const [loading, setLoading] =
    useState(false);
  const [error, setError] =
    useState('');

  const updatePassword = async () => {
    if (loading) return;

    setError('');

    if (
      !currentPassword ||
      !newPassword ||
      !confirmPassword
    ) {
      setError('Please fill in all password fields.');
      return;
    }

    if (newPassword.length < 12) {
      setError(
        'Your new password must contain at least 12 characters.'
      );
      return;
    }

    if (
      !/[a-z]/.test(newPassword) ||
      !/[A-Z]/.test(newPassword) ||
      !/[0-9]/.test(newPassword) ||
      !/[^a-zA-Z0-9]/.test(newPassword)
    ) {
      setError(
        'Use uppercase and lowercase letters, numbers, and a special character.'
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('New passwords do not match.');
      return;
    }

    if (currentPassword === newPassword) {
      setError(
        'Your new password must be different from your current password.'
      );
      return;
    }

    setLoading(true);

    try {
      const token = await getAdminToken();

      if (!token) {
        throw new Error(
          'Your admin session has expired. Please log in again.'
        );
      }

      const response = await fetch(
        `${API_BASE_URL}/auth/change-password`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            current_password: currentPassword,
            new_password: newPassword,
          }),
        }
      );

      if (!response.ok) {
        let message = 'Unable to update password.';

        try {
          const body = await response.json();

          if (typeof body.detail === 'string') {
            message = body.detail;
          }
        } catch {
        }

        throw new Error(message);
      }

      await clearAdminSession();

      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');

      Alert.alert(
        'Password Updated',
        'Your administrator password has been changed. Please log in with your new password.',
        [
          {
            text: 'OK',
            onPress: () => {
              router.replace('/admin-login');
            },
          },
        ],
        { cancelable: false }
      );
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Unable to update password.';

      if (
        message.includes('Network request failed') ||
        message.includes('Failed to fetch')
      ) {
        setError(
          'Cannot reach the server. Check your Wi-Fi and make sure FastAPI is running.'
        );
      } else {
        setError(message);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Image
        source={require('../../assets/images/palm.png')}
        style={styles.decorativeLeaf}
        resizeMode="contain"
        pointerEvents="none"
      />

      <KeyboardAvoidingView
        style={styles.keyboardContainer}
        behavior={
          Platform.OS === 'ios' ? 'padding' : undefined
        }
      >
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.backContainer}>
            <BackButton />
          </View>

          <Text style={styles.title}>
            Change Password
          </Text>

          <Text style={styles.subtitle}>
            Update your administrator password
          </Text>
          <View style={styles.largeIconBox}>
            <Image
              source={require('../../assets/images/padlock.png')}
              style={styles.largeLock}
              resizeMode="contain"
            />
          </View>

          <View style={styles.fields}>
            <PasswordField
              placeholder="Current Password"
              value={currentPassword}
              onChangeText={setCurrentPassword}
              visible={showCurrent}
              onToggleVisibility={() =>
                setShowCurrent(value => !value)
              }
              editable={!loading}
              autoComplete="current-password"
            />

            <PasswordField
              placeholder="New Password"
              value={newPassword}
              onChangeText={setNewPassword}
              visible={showNew}
              onToggleVisibility={() =>
                setShowNew(value => !value)
              }
              editable={!loading}
              autoComplete="new-password"
            />

            <PasswordField
              placeholder="Confirm New Password"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              visible={showConfirm}
              onToggleVisibility={() =>
                setShowConfirm(value => !value)
              }
              editable={!loading}
              autoComplete="new-password"
            />
          </View>

          {error ? (
            <Text style={styles.errorText}>
              {error}
            </Text>
          ) : null}

          <Pressable
            style={({ pressed }) => [
              styles.updateButton,
              pressed && styles.pressed,
              loading && styles.disabled,
            ]}
            onPress={updatePassword}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.updateText}>
                Update Password
              </Text>
            )}
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  keyboardContainer: {
    flex: 1,
  },

  decorativeLeaf: {
    position: 'absolute',
    width: 220,
    height: 220,
    bottom: -60,
    left: -172,
    opacity: 0.55,
    tintColor: '#8ABB94',
  },

  content: {
    flexGrow: 1,
    paddingTop: 76,
    paddingHorizontal: 24,
    paddingBottom: 55,
  },

  backContainer: {
    alignSelf: 'flex-start',
    marginBottom: 25,
  },

  title: {
    color: COLORS.text,
    fontSize: 28,
    fontWeight: '600',
    marginBottom: 4,
  },

  subtitle: {
    color: COLORS.text,
    fontSize: 14,
    marginBottom: 24,
  },

  largeIconBox: {
    width: 194,
    height: 167,
    backgroundColor: COLORS.iconBackground,
    borderRadius: 16,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 35,
  },

  largeLock: {
    width: 142,
    height: 142,
  },

  fields: {
    width: '100%',
    gap: 21,
  },

  inputContainer: {
    width: '100%',
    height: 57,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 15,
    gap: 14,
  },

  inputLock: {
    width: 25,
    height: 25,
  },

  input: {
    flex: 1,
    height: '100%',
    color: COLORS.text,
    fontSize: 16,
    paddingVertical: 0,
  },

  errorText: {
    color: '#B23737',
    fontSize: 13,
    lineHeight: 19,
    marginTop: 16,
  },

  updateButton: {
    width: '94%',
    height: 56,
    alignSelf: 'center',
    backgroundColor: COLORS.text,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 45,
  },

  updateText: {
    color: COLORS.white,
    fontSize: 19,
    fontWeight: '600',
  },

  pressed: {
    opacity: 0.8,
    transform: [{ scale: 0.98 }],
  },

  disabled: {
    opacity: 0.6,
  },
});
