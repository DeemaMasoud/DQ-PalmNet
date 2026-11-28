
import React, {
  useCallback,
  useState,
} from 'react';

import {
  View,
  Text,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Alert,
  StatusBar,
} from 'react-native';

import {
  useRouter,
  useFocusEffect,
} from 'expo-router';

import { fetch } from 'expo/fetch';

import BackButton from '../components/BackButton';

import {
  API_BASE_URL,
  getAdminToken,
  logoutAdmin,
  clearAdminSession,
} from '../lib/admin-session';

const COLORS = {
  background: '#F9FFEF',
  text: '#0D4318',
  profileCard: '#F8F1F1',
  profileCircle: '#C7F3B2',
  iconBackground: '#D2ECC7',
  white: '#FFFFFF',
  logout: '#B23737',
};

export default function AdminSettingsScreen() {
  const router = useRouter();

  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let active = true;

      const loadAdminProfile = async () => {
        setLoading(true);

        try {
          const token = await getAdminToken();

          if (!token) {
            if (active) {
              router.replace('/admin-login');
            }
            return;
          }

          const response = await fetch(
            `${API_BASE_URL}/auth/me`,
            {
              method: 'GET',
              headers: {
                Authorization: `Bearer ${token}`,
              },
            }
          );

          if (response.status === 401) {
            await clearAdminSession();

            if (active) {
              router.replace('/admin-login');
            }
            return;
          }

          if (!response.ok) {
            throw new Error(
              'Unable to load administrator profile.'
            );
          }

          const data = await response.json();

          if (
            typeof data.email !== 'string' ||
            !data.email
          ) {
            throw new Error(
              'Invalid administrator profile.'
            );
          }

          if (active) {
            setEmail(data.email);
          }
        } catch (error) {
          console.error(
            'Admin profile error:',
            error
          );

          if (active) {
            Alert.alert(
              'Connection Error',
              'Unable to load the administrator profile. Check that FastAPI is running.'
            );
          }
        } finally {
          if (active) {
            setLoading(false);
          }
        }
      };

      loadAdminProfile();

      return () => {
        active = false;
      };
    }, [router])
  );

  const openChangePassword = () => {
  router.push('/change-password');
};

  const confirmLogout = () => {
    if (loggingOut) return;

    Alert.alert(
      'Log Out',
      'Are you sure you want to log out of the administrator account?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Log Out',
          style: 'destructive',
          onPress: async () => {
            setLoggingOut(true);

            try {
              await logoutAdmin();
            } catch (error) {
              console.error(
                'Logout request error:',
                error
              );

              // Clear the local session even if the
              // backend cannot be reached.
              await clearAdminSession();
            } finally {
              setLoggingOut(false);
              router.replace('/home');
            }
          },
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />

      <Image
        source={require('../../assets/images/palm.png')}
        style={styles.decorativeLeaf}
        resizeMode="contain"
        pointerEvents="none"
      />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.backContainer}>
          <BackButton />
        </View>

        <Text style={styles.title}>
          Admin Settings
        </Text>

        <Text style={styles.subtitle}>
          Manage your administrator account
        </Text>

        <View style={styles.profileCard}>
          <View style={styles.profileCircle}>
            <Image
              source={require('../../assets/images/user.png')}
              style={styles.userIcon}
              resizeMode="contain"
            />
          </View>

          <View style={styles.profileText}>
            <Text style={styles.profileName}>
              Administrator
            </Text>

            {loading ? (
              <ActivityIndicator
                size="small"
                color={COLORS.text}
                style={styles.emailLoader}
              />
            ) : (
              <Text
                style={styles.profileEmail}
                numberOfLines={2}
              >
                {email || 'Email unavailable'}
              </Text>
            )}
          </View>
        </View>

        <Pressable
          style={({ pressed }) => [
            styles.passwordCard,
            pressed && styles.pressed,
          ]}
          onPress={openChangePassword}
        >
          <View style={styles.passwordIconBox}>
            <Image
              source={require('../../assets/images/padlock.png')}
              style={styles.padlockIcon}
              resizeMode="contain"
            />
          </View>

          <View style={styles.passwordText}>
            <Text style={styles.passwordTitle}>
              Change Password
            </Text>

            <Text style={styles.passwordDescription}>
              Update your account password
            </Text>
          </View>
        </Pressable>
      </ScrollView>

      <View style={styles.logoutContainer}>
        <Pressable
          style={({ pressed }) => [
            styles.logoutButton,
            pressed && styles.pressed,
            loggingOut && styles.disabled,
          ]}
          onPress={confirmLogout}
          disabled={loggingOut}
        >
          {loggingOut ? (
            <ActivityIndicator
              size="small"
              color={COLORS.white}
            />
          ) : (
            <Image
              source={require('../../assets/images/log-out.png')}
              style={styles.logoutIcon}
              resizeMode="contain"
            />
          )}

          <Text style={styles.logoutText}>
            {loggingOut ? 'Logging Out...' : 'Log Out'}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  decorativeLeaf: {
    position: 'absolute',
    width: 220,
    height: 220,
    bottom: -55,
    left: -170,
    opacity: 0.55,
    tintColor: '#8ABB94',
  },

  content: {
    flexGrow: 1,
    paddingTop: 76,
    paddingHorizontal: 24,
    paddingBottom: 120,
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
    marginBottom: 23,
  },


  profileCard: {
    width: '100%',
    minHeight: 113,
    backgroundColor: COLORS.profileCard,
    borderRadius: 17,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 12,
    marginBottom: 15,
  },

  profileCircle: {
    width: 92,
    height: 87,
    borderRadius: 46,
    backgroundColor: COLORS.profileCircle,
    alignItems: 'center',
    justifyContent: 'center',
  },

  userIcon: {
    width: 46,
    height: 46,
  },

  profileText: {
    flex: 1,
    marginLeft: 18,
  },

  profileName: {
    color: COLORS.text,
    fontSize: 22,
    fontWeight: '500',
    marginBottom: 3,
  },

  profileEmail: {
    color: COLORS.text,
    fontSize: 14,
    lineHeight: 19,
  },

  emailLoader: {
    alignSelf: 'flex-start',
    marginTop: 5,
  },

  passwordCard: {
    width: '100%',
    minHeight: 72,
    backgroundColor: COLORS.white,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 9,

    shadowColor: '#000000',
    shadowOffset: {
      width: 0,
      height: 3,
    },
    shadowOpacity: 0.13,
    shadowRadius: 4,
    elevation: 3,
  },

  passwordIconBox: {
    width: 55,
    height: 52,
    backgroundColor: COLORS.iconBackground,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },

  padlockIcon: {
    width: 37,
    height: 37,
  },

  passwordText: {
    flex: 1,
    marginLeft: 12,
  },

  passwordTitle: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '500',
    marginBottom: 3,
  },

  passwordDescription: {
    color: COLORS.text,
    fontSize: 13,
  },

  logoutContainer: {
    position: 'absolute',
    bottom: 45,
    left: 24,
    right: 24,
  },

  logoutButton: {
    width: '100%',
    height: 56,
    backgroundColor: COLORS.logout,
    borderRadius: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },

  logoutIcon: {
    width: 26,
    height: 26,
  },

  logoutText: {
    color: COLORS.white,
    fontSize: 19,
    fontWeight: '500',
  },

  pressed: {
    opacity: 0.8,
    transform: [
      { scale: 0.98 },
    ],
  },

  disabled: {
    opacity: 0.65,
  },
});
