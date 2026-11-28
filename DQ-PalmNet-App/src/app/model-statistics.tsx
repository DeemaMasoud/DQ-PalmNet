
import React, {
  useCallback,
  useState,
} from 'react';

import {
  View,
  Text,
  Image,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Pressable,
} from 'react-native';

import {
  useFocusEffect,
  useRouter,
} from 'expo-router';

import { fetch } from 'expo/fetch';

import Svg, { Circle } from 'react-native-svg';

import BackButton from '../components/BackButton';

import {
  API_BASE_URL,
  getAdminToken,
} from '../lib/admin-session';

const COLORS = {
  background: '#F9FFEF',
  text: '#0D4318',
  statsFill: '#EBFFE2',
  statsBorder: '#CDE6C2',
  chartCard: '#FFFFFF',
  chartBorder: '#D6D6D6',
};

const CLASS_COLORS: Record<string, string> = {
  black_scorch: '#28743B',
  white_scale: '#659C72',
  dubas_infestation: '#8AC599',
  healthy: '#90EEA7',
};

const DONUT_COLORS: Record<string, string> = {
  black_scorch: '#25BD48',
  white_scale: '#FFF47A',
  dubas_infestation: '#D95B32',
  healthy: '#3BCFDE',
};

type ClassStat = {
  key: string;
  name: string;
  count: number;
  percentage: number;
};

type Statistics = {
  total_scans: number;
  average_confidence: number | null;
  accuracy: number | null;
  accuracy_note: string;
  class_counts: ClassStat[];
  user_counts: {
    User: number;
    Admin: number;
  };
};

function StatisticCard({
  icon,
  iconSize,
  value,
  label,
}: {
  icon: number;
  iconSize: number;
  value: string;
  label: string;
}) {
  return (
    <View style={styles.statCard}>
      <Image
        source={icon}
        style={{
          width: iconSize,
          height: iconSize,
        }}
        resizeMode="contain"
      />

      <Text
        style={styles.statValue}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {value}
      </Text>

      <Text
        style={styles.statLabel}
        numberOfLines={2}
      >
        {label}
      </Text>
    </View>
  );
}

function PredictionsBarChart({
  classes,
}: {
  classes: ClassStat[];
}) {

  const maxCount = Math.max(
    1,
    ...classes.map(item => item.count)
  );

  const step = Math.max(1, Math.ceil(maxCount / 5));
  const chartMax = step * 5;

  const chartHeight = 180;

  const ticks = [
    chartMax,
    chartMax - step,
    chartMax - step * 2,
    chartMax - step * 3,
    chartMax - step * 4,
    0,
  ];


  return (
    <View style={styles.chartCard}>
      <Text style={styles.chartTitle}>
        Predictions by Class
      </Text>

      <View style={styles.barChartRow}>
        <View
          style={[
            styles.yAxis,
            { height: chartHeight },
          ]}
        >
          {ticks.map((tick, index) => (
            <Text
              key={index}
              style={styles.axisValue}
            >
              {tick}
            </Text>
          ))}
        </View>

        <View style={styles.barChartMain}>
          <View
            style={[
              styles.plotArea,
              { height: chartHeight },
            ]}
          >
            {ticks.map((tick, index) => (
              <View
                key={index}
                style={[
                  styles.gridLine,
                  {
                    top:
                      (index / (ticks.length - 1)) *
                      chartHeight,
                  },
                ]}
              />
            ))}

            <View style={styles.barsRow}>
              {classes.map(item => {
                const barHeight =
                  (item.count / chartMax) *
                  chartHeight;

                return (
                  <View
                    key={item.key}
                    style={styles.barColumn}
                  >
                    <Text
                      style={[
                        styles.barCount,
                        {
                          color:
                            CLASS_COLORS[item.key] ??
                            '#398248',
                        },
                      ]}
                    >
                      {item.count}
                    </Text>

                    <View
                      style={[
                        styles.bar,
                        {
                          height:
                            item.count === 0
                              ? 0
                              : Math.max(3, barHeight),
                          backgroundColor:
                            CLASS_COLORS[item.key] ??
                            '#398248',
                        },
                      ]}
                    />
                  </View>
                );
              })}
            </View>
          </View>

          <View style={styles.xLabelsRow}>
            {classes.map(item => (
              <Text
                key={item.key}
                style={styles.xLabel}
                numberOfLines={2}
              >
                {item.name}
              </Text>
            ))}
          </View>
        </View>
      </View>
    </View>
  );
}

function ClassDistribution({
  classes,
  total,
}: {
  classes: ClassStat[];
  total: number;
}) {
  const size = 135;
  const stroke = 32;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;

  let cumulativePercentage = 0;

  return (
    <View style={styles.chartCard}>
      <Text style={styles.chartTitle}>
        Class Distribution
      </Text>

      <View style={styles.distributionRow}>
        <View style={styles.pieContainer}>
          <Svg width={size} height={size}>
            <Circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              stroke="#DCE8DA"
              strokeWidth={stroke}
              fill="none"
            />

            {total > 0 &&
              classes.map(item => {
                const fraction =
                  item.count / total;

                const startingFraction =
                  cumulativePercentage;

                cumulativePercentage += fraction;

                return (
                  <Circle
                    key={item.key}
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    fill="none"
                    stroke={
                      DONUT_COLORS[item.key] ??
                      '#398248'
                    }
                    strokeWidth={stroke}
                    strokeDasharray={
                      `${fraction * circumference} ` +
                      `${(1 - fraction) * circumference}`
                    }
                    strokeDashoffset={
                      -startingFraction *
                      circumference
                    }
                    rotation={-90}
                    origin={
                      `${size / 2}, ${size / 2}`
                    }
                  />
                );
              })}
          </Svg>

          <View style={styles.pieCenter}>
            <Text style={styles.pieTotal}>
              {total}
            </Text>

            <Text style={styles.pieLabel}>
              Scans
            </Text>
          </View>
        </View>

        <View style={styles.legend}>
          {classes.map(item => (
            <View
              key={item.key}
              style={styles.legendRow}
            >
              <View
                style={[
                  styles.legendColor,
                  {
                    backgroundColor:
                      DONUT_COLORS[item.key] ??
                      '#398248',
                  },
                ]}
              />

              <Text
                style={styles.legendName}
                numberOfLines={2}
              >
                {item.name}
              </Text>

              <Text style={styles.legendPercent}>
                {item.percentage.toFixed(1)}%
              </Text>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

export default function ModelStatisticsScreen() {
  const router = useRouter();

  const [statistics, setStatistics] =
    useState<Statistics | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadStatistics = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const token = await getAdminToken();

      if (!token) {
        router.replace('/admin-login');
        return;
      }

      const response = await fetch(
        `${API_BASE_URL}/statistics`,
        {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (response.status === 401) {
        router.replace('/admin-login');
        return;
      }

      if (!response.ok) {
        throw new Error(
          `Unable to load statistics (${response.status}).`
        );
      }

      const data =
        (await response.json()) as Statistics;

      if (
        typeof data.total_scans !== 'number' ||
        !Array.isArray(data.class_counts)
      ) {
        throw new Error(
          'The server returned invalid statistics.'
        );
      }

      setStatistics(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load statistics.'
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  useFocusEffect(
    useCallback(() => {
      loadStatistics();
    }, [loadStatistics])
  );

  const goBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/admin-dashboard');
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

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.backContainer}>
          <BackButton />
        </View>

        <Text style={styles.title}>
          Model Statistics
        </Text>

        <Text style={styles.subtitle}>
          Review prediction trends and summaries
        </Text>

        {loading ? (
          <View style={styles.statusContainer}>
            <ActivityIndicator
              size="large"
              color="#398248"
            />
            <Text style={styles.statusText}>
              Loading model statistics...
            </Text>
          </View>
        ) : error ? (
          <View style={styles.statusContainer}>
            <Text style={styles.statusText}>
              {error}
            </Text>

            <Pressable
              style={styles.retryButton}
              onPress={loadStatistics}
            >
              <Text style={styles.retryText}>
                Try Again
              </Text>
            </Pressable>
          </View>
        ) : statistics ? (
          <>
            <View style={styles.statsRow}>
              <StatisticCard
                icon={require('../../assets/images/digital.png')}
                iconSize={31}
                value={String(statistics.total_scans)}
                label="Total Scans"
              />

              <StatisticCard
                icon={require('../../assets/images/line_graph.png')}
                iconSize={35}
                value={
                  statistics.average_confidence === null
                    ? '—'
                    : `${statistics.average_confidence.toFixed(1)}%`
                }
                label="Avg. Confidence"
              />

              <StatisticCard
                icon={require('../../assets/images/medal.png')}
                iconSize={31}
                value={
                    statistics.accuracy === null
                    ? 'N/A'
                    : `${statistics.accuracy.toFixed(1)}%`
                }
                label="Test Accuracy"
                />
            </View>

            <PredictionsBarChart
              classes={statistics.class_counts}
            />

            <ClassDistribution
              classes={statistics.class_counts}
              total={statistics.total_scans}
            />

            <Text style={styles.note}>
                Test accuracy is based on 135 labeled images
                from Experiment 2. Average confidence is
                calculated from saved app predictions.
                </Text>
          </>
        ) : null}
      </ScrollView>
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
    bottom: -60,
    left: -173,
    opacity: 0.55,
    tintColor: '#8ABB94',
  },

  content: {
    flexGrow: 1,
    paddingTop: 76,
    paddingHorizontal: 16,
    paddingBottom: 45,
  },

  backContainer: {
    alignSelf: 'flex-start',
    marginLeft: 10,
    marginBottom: 24,
  },

  title: {
    fontSize: 28,
    fontWeight: '600',
    color: COLORS.text,
    marginLeft: 14,
  },

  subtitle: {
    fontSize: 14,
    color: COLORS.text,
    marginLeft: 14,
    marginBottom: 14,
  },

  statsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 23,
  },

  statCard: {
    flex: 1,
    minWidth: 0,
    height: 122,
    borderRadius: 16,
    backgroundColor: COLORS.statsFill,
    borderWidth: 1,
    borderColor: COLORS.statsBorder,
    paddingHorizontal: 10,
    paddingVertical: 11,
    justifyContent: 'space-between',

    shadowColor: '#000000',
    shadowOffset: {
      width: 0,
      height: 3,
    },
    shadowOpacity: 0.13,
    shadowRadius: 4,
    elevation: 3,
  },

  statValue: {
    fontSize: 25,
    fontWeight: '500',
    color: COLORS.text,
  },

  statLabel: {
    fontSize: 11,
    color: COLORS.text,
  },

  chartCard: {
    width: '100%',
    backgroundColor: COLORS.chartCard,
    borderRadius: 17,
    borderColor: COLORS.chartBorder,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingTop: 14,
    paddingBottom: 18,
    marginBottom: 22,
  },

  chartTitle: {
    color: COLORS.text,
    fontSize: 21,
    fontWeight: '600',
    marginBottom: 14,
  },

  barChartRow: {
    flexDirection: 'row',
    width: '100%',
    paddingRight: 3,
  },

  yAxis: {
    width: 28,
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingRight: 5,
  },

  axisValue: {
    color: COLORS.text,
    fontSize: 10,
  },

  barChartMain: {
    flex: 1,
  },

  plotArea: {
    position: 'relative',
    borderLeftWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#83968A',
  },

  gridLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: '#EDF1EB',
  },

  barsRow: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: '100%',
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 5,
    gap: 8,
  },

  barColumn: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },

  bar: {
    width: '100%',
    maxWidth: 58,
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
  },

  barCount: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 3,
  },

  xLabelsRow: {
    flexDirection: 'row',
    paddingTop: 8,
    paddingHorizontal: 5,
    gap: 8,
  },

  xLabel: {
    flex: 1,
    color: COLORS.text,
    fontSize: 10,
    textAlign: 'center',
    lineHeight: 13,
  },

  distributionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingBottom: 5,
  },

  pieContainer: {
    width: 135,
    height: 135,
    justifyContent: 'center',
    alignItems: 'center',
  },

  pieCenter: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },

  pieTotal: {
    color: COLORS.text,
    fontSize: 17,
    fontWeight: '600',
  },

  pieLabel: {
    color: COLORS.text,
    fontSize: 11,
  },

  legend: {
    flex: 1,
    gap: 13,
  },

  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },

  legendColor: {
    width: 13,
    height: 13,
    borderRadius: 4,
  },

  legendName: {
    flex: 1,
    color: COLORS.text,
    fontSize: 10,
  },

  legendPercent: {
    color: COLORS.text,
    fontSize: 10,
  },

  note: {
    color: COLORS.text,
    fontSize: 11,
    lineHeight: 17,
    opacity: 0.75,
    textAlign: 'center',
    paddingHorizontal: 12,
  },

  statusContainer: {
    alignItems: 'center',
    marginTop: 65,
    gap: 15,
  },

  statusText: {
    fontSize: 14,
    color: COLORS.text,
    textAlign: 'center',
  },

  retryButton: {
    paddingHorizontal: 28,
    paddingVertical: 13,
    backgroundColor: '#408A4F',
    borderRadius: 12,
  },

  retryText: {
    color: '#FFFFFF',
    fontSize: 16,
  },
});
