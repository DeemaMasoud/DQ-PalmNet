
import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  StatusBar,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { fetch } from 'expo/fetch';
import { API_BASE_URL, getAdminToken } from '../lib/admin-session';

const COLORS = {
  background: '#F9FFEF',
  text: '#0D4318',
  statsCard: '#CDE6C2',
  iconBackground: '#D5E3CF',
  toolCard: '#FFFFFF',
};

type DashboardStatistics = {
  total_scans: number;
  average_confidence: number | null;
};

export default function AdminDashboardScreen() {
  const router = useRouter();

  const [totalScans, setTotalScans] = useState<number | null>(null);
  const [averageConfidence, setAverageConfidence] = useState<number | null>(null);
  const [loadingStats, setLoadingStats] = useState(true);

  useFocusEffect(
    useCallback(() => {
      let active = true;

      const loadDashboardStatistics = async () => {
        if (active) {
          setLoadingStats(true);
        }

        try {
          const token = await getAdminToken();

          if (!token) {
            if (active) {
              router.replace('/admin-login');
            }
            return;
          }

          const response = await fetch(`${API_BASE_URL}/statistics`, {
            method: 'GET',
            headers: {
              Authorization: `Bearer ${token}`,
            },
          });

          if (response.status === 401) {
            if (active) {
              router.replace('/admin-login');
            }
            return;
          }

          if (!response.ok) {
            throw new Error(`Statistics request failed: ${response.status}`);
          }

          const data = (await response.json()) as DashboardStatistics;

          if (
            typeof data.total_scans !== 'number' ||
            data.total_scans < 0 ||
            (data.average_confidence !== null &&
              (typeof data.average_confidence !== 'number' ||
                !Number.isFinite(data.average_confidence)))
          ) {
            throw new Error('The server returned invalid statistics.');
          }

          if (active) {
            setTotalScans(data.total_scans);
            setAverageConfidence(data.average_confidence);
          }
        } catch (error) {
          console.error('Dashboard statistics error:', error);

          if (active) {
            setTotalScans(null);
            setAverageConfidence(null);
          }
        } finally {
          if (active) {
            setLoadingStats(false);
          }
        }
      };

      loadDashboardStatistics();

      return () => {
        active = false;
      };
    }, [router])
  );

  const openScan = () => {
    router.push({
      pathname: '/upload',
      params: {
        source: 'admin',
      },
    });
  };

  const openHistory = () => {
    router.push('/prediction-history');
  };

  const openStatistics = () => {
    router.push('/model-statistics');
  };

  const openSettings = () => {
    router.push('/admin-settings');
  };

  const tools = [
    {
      title: 'Scan a Leaf',
      description: 'Classify a new image',
      icon: require('../../assets/images/photo-camera-green.png'),
      iconSize: 33,
      onPress: openScan,
    },
    {
      title: 'Prediction History',
      description: 'Review previous scans',
      icon: require('../../assets/images/history.png'),
      iconSize: 39,
      onPress: openHistory,
    },
    {
      title: 'Model Statistics',
      description: 'View prediction summaries',
      icon: require('../../assets/images/line_graph.png'),
      iconSize: 35,
      onPress: openStatistics,
    },
    {
      title: 'Admin Settings',
      description: 'Manage account and log out',
      icon: require('../../assets/images/setting.png'),
      iconSize: 37,
      onPress: openSettings,
    },
  ];

  return (
    <SafeAreaView style={styles.container}>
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
        <View style={styles.headerRow}>
          <View style={styles.headerText}>
            <Text style={styles.title}>Admin Dashboard</Text>
            <Text style={styles.subtitle}>Manage and review predictions</Text>
          </View>

          <View style={styles.verifiedCircle}>
            <Image
              source={require('../../assets/images/verified.png')}
              style={styles.verifiedIcon}
              resizeMode="contain"
            />
          </View>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statsCard}>
            <Image
              source={require('../../assets/images/digital.png')}
              style={styles.digitalIcon}
              resizeMode="contain"
            />

            {loadingStats ? (
              <ActivityIndicator
                size="small"
                color={COLORS.text}
                style={styles.statLoader}
              />
            ) : (
              <Text style={styles.statsValue}>
                {totalScans === null ? '—' : totalScans}
              </Text>
            )}

            <Text style={styles.statsLabel}>Total Scans</Text>
          </View>

          <View style={styles.statsCard}>
            <Image
              source={require('../../assets/images/line_graph.png')}
              style={styles.graphIcon}
              resizeMode="contain"
            />

            {loadingStats ? (
              <ActivityIndicator
                size="small"
                color={COLORS.text}
                style={styles.statLoader}
              />
            ) : (
              <Text
                style={styles.statsValue}
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                {averageConfidence === null
                  ? '—'
                  : `${averageConfidence.toFixed(1)}%`}
              </Text>
            )}

            <Text style={styles.statsLabel}>Avg. Confidence</Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Admin Tools</Text>

        <View style={styles.toolsContainer}>
          {tools.map(tool => (
            <Pressable
              key={tool.title}
              style={({ pressed }) => [
                styles.toolCard,
                pressed && styles.pressed,
              ]}
              onPress={tool.onPress}
            >
              <View style={styles.iconBox}>
                <Image
                  source={tool.icon}
                  style={{
                    width: tool.iconSize,
                    height: tool.iconSize,
                  }}
                  resizeMode="contain"
                />
              </View>

              <View style={styles.toolText}>
                <Text style={styles.toolTitle}>{tool.title}</Text>
                <Text style={styles.toolDescription}>
                  {tool.description}
                </Text>
              </View>

              <Image
                source={require('../../assets/images/next.png')}
                style={styles.nextIcon}
                resizeMode="contain"
              />
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  content: {
    flexGrow: 1,
    paddingHorizontal: 22,
    paddingTop: 25,
    paddingBottom: 55,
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

  headerRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 13,
  },

  headerText: {
    flex: 1,
    paddingRight: 10,
  },

  title: {
    color: COLORS.text,
    fontSize: 27,
    fontWeight: '600',
  },

  subtitle: {
    color: COLORS.text,
    fontSize: 14,
    marginTop: 4,
  },

  verifiedCircle: {
    width: 58,
    height: 57,
    borderRadius: 29,
    backgroundColor: COLORS.iconBackground,
    alignItems: 'center',
    justifyContent: 'center',
  },

  verifiedIcon: {
    width: 40,
    height: 40,
  },

  statsRow: {
    width: '100%',
    flexDirection: 'row',
    gap: 10,
    marginBottom: 22,
  },

  statsCard: {
    flex: 1,
    minWidth: 0,
    minHeight: 120,
    backgroundColor: COLORS.statsCard,
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 12,
    justifyContent: 'space-between',
    shadowColor: '#000000',
    shadowOffset: {
      width: 0,
      height: 3,
    },
    shadowOpacity: 0.14,
    shadowRadius: 4,
    elevation: 4,
  },

  digitalIcon: {
    width: 31,
    height: 31,
  },

  graphIcon: {
    width: 35,
    height: 35,
  },

  statsValue: {
    color: COLORS.text,
    fontSize: 27,
    fontWeight: '500',
    marginTop: 4,
  },

  statsLabel: {
    color: COLORS.text,
    fontSize: 14,
    marginTop: 2,
  },

  statLoader: {
    alignSelf: 'flex-start',
    marginTop: 9,
    marginBottom: 6,
  },

  sectionTitle: {
    fontSize: 23,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 10,
  },

  toolsContainer: {
    width: '100%',
    gap: 12,
  },

  toolCard: {
    width: '100%',
    minHeight: 72,
    backgroundColor: COLORS.toolCard,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingLeft: 9,
    paddingRight: 12,
    shadowColor: '#000000',
    shadowOffset: {
      width: 0,
      height: 3,
    },
    shadowOpacity: 0.14,
    shadowRadius: 4,
    elevation: 4,
  },

  iconBox: {
    width: 67,
    height: 57,
    backgroundColor: COLORS.iconBackground,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },

  toolText: {
    flex: 1,
    paddingLeft: 12,
    paddingRight: 4,
  },

  toolTitle: {
    fontSize: 17,
    fontWeight: '500',
    color: COLORS.text,
  },

  toolDescription: {
    fontSize: 12,
    color: COLORS.text,
    marginTop: 4,
  },

  nextIcon: {
    width: 34,
    height: 34,
    marginLeft: 4,
  },

  pressed: {
    opacity: 0.8,
    transform: [{ scale: 0.98 }],
  },
});
