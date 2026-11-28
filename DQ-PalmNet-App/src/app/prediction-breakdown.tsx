
import React, { useEffect, useMemo, useState } from 'react';

import {
  View, Text, Image, Pressable,
  ScrollView, StyleSheet,
} from 'react-native';

import {
  useLocalSearchParams,
  useRouter,
} from 'expo-router';

import Svg, { Circle } from 'react-native-svg';

import { getAdminToken } from '../lib/admin-session';

const COLORS = {
  background: '#F9FFEF',
  text: '#0D4318',
  prediction: '#EBFFE2',
  donutFilled: '#398248',
  donutEmpty: '#C6DECA',
  barFilled: '#256E34',
  barEmpty: '#CDD5BF',
};

const NAMES: Record<string, string> = {
  black_scorch: 'Black Scorch',
  dubas_infestation: 'Dubas Infestation',
  white_scale: 'White Scale',
  healthy: 'Healthy',
};

function Donut({ value }: { value: number }) {
  const size = 132;
  const stroke = 8;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;

  return (
    <View style={styles.donut}>
      <Svg width={size} height={size}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={COLORS.donutEmpty}
          strokeWidth={stroke}
          fill="none"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={COLORS.donutFilled}
          strokeWidth={stroke}
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={
            circumference * (1 - value / 100)
          }
          rotation={-90}
          origin={`${size / 2}, ${size / 2}`}
          fill="none"
        />
      </Svg>
      <View style={styles.donutCenter}>
        <Text style={styles.confidenceNumber}>
          {Math.round(value)}%
        </Text>
        <Text style={styles.confidenceLabel}>
          Confidence
        </Text>
      </View>
    </View>
  );
}

export default function PredictionBreakdownScreen() {
  const router = useRouter();

  const {
    imageUri,
    classKey,
    confidence,
    probabilities,
    historyImage,
  } = useLocalSearchParams<{
    imageUri?: string;
    classKey?: string;
    confidence?: string;
    probabilities?: string;
    historyImage?: string;
  }>();

  const [token, setToken] = useState<string | null>(null);

  useEffect(() => {
    if (historyImage !== '1') return;

    getAdminToken().then(setToken).catch(() => {
      setToken(null);
    });
  }, [historyImage]);

  const data = useMemo(() => {
    try {
      if (
        !classKey ||
        !NAMES[classKey] ||
        !probabilities
      ) {
        return null;
      }

      const score = Number(confidence);
      const parsed = JSON.parse(probabilities);

      if (
        !Number.isFinite(score) ||
        score < 0 ||
        score > 100 ||
        !parsed ||
        typeof parsed !== 'object' ||
        Array.isArray(parsed)
      ) {
        return null;
      }

      const classes = Object.keys(NAMES).map(key => {
        const value = parsed[key];

        if (
          typeof value !== 'number' ||
          !Number.isFinite(value) ||
          value < 0 ||
          value > 100
        ) {
          throw new Error('Invalid probability');
        }

        return {
          key,
          name: NAMES[key],
          value,
        };
      });

      classes.sort((a, b) => b.value - a.value);

      return {
        className: NAMES[classKey],
        confidence: score,
        classes,
      };
    } catch {
      return null;
    }
  }, [classKey, confidence, probabilities]);

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Pressable
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Image
            source={require('../../assets/images/back.png')}
            style={styles.backIcon}
            resizeMode="contain"
          />
        </Pressable>

        <Text style={styles.title}>
          Prediction Breakdown
        </Text>

        <View style={styles.imageFrame}>
          {imageUri && (
            <Image
              source={{
                uri: imageUri,
                ...(historyImage === '1' && token
                  ? {
                      headers: {
                        Authorization: `Bearer ${token}`,
                      },
                    }
                  : {}),
              }}
              style={styles.photo}
              resizeMode="cover"
            />
          )}
        </View>

        {!data ? (
          <Text style={styles.errorText}>
            Prediction data unavailable.
            Return to Prediction Results.
          </Text>
        ) : (
          <>
            <View style={styles.predictionCard}>
              <View style={styles.predictionInfo}>
                <Text style={styles.resultLabel}>
                  Prediction Result
                </Text>
                <Text style={styles.diseaseName}>
                  {data.className}
                </Text>
              </View>
              <Donut value={data.confidence} />
            </View>

            <View style={styles.probabilitiesCard}>
              <Text style={styles.sectionTitle}>
                Class Probabilities
              </Text>

              {data.classes.map(item => (
                <View
                  key={item.key}
                  style={styles.probabilityItem}
                >
                  <View style={styles.probabilityHeader}>
                    <Text style={styles.className}>
                      {item.name}
                    </Text>
                    <Text style={styles.percentage}>
                      {item.value.toFixed(1)}%
                    </Text>
                  </View>

                  <View style={styles.barBackground}>
                    <View
                      style={[
                        styles.barFill,
                        {
                          width: `${item.value}%`,
                        },
                      ]}
                    />
                  </View>
                </View>
              ))}
            </View>

            <Text style={styles.disclaimer}>
              Percentages represent relative scores
              for the four supported classes, not
              a guaranteed diagnosis.
            </Text>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    flexGrow: 1,
    paddingTop: 76,
    paddingHorizontal: 24,
    paddingBottom: 35,
    alignItems: 'center',
  },
  backButton: {
    width: 82,
    height: 46,
    borderRadius: 25,
    backgroundColor: '#65A472',
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'flex-start',
    marginBottom: 23,
  },
  backIcon: {
    width: 39,
    height: 39,
  },
  title: {
    fontSize: 28,
    fontWeight: '600',
    color: COLORS.text,
    textAlign: 'center',
    marginBottom: 20,
  },
  imageFrame: {
    width: '100%',
    height: 235,
    borderRadius: 17,
    overflow: 'hidden',
    backgroundColor: '#E4F0DF',
    shadowColor: '#000000',
    shadowOpacity: 0.12,
    shadowOffset: { width: 0, height: 3 },
    shadowRadius: 5,
    elevation: 3,
  },
  photo: {
    width: '100%',
    height: '100%',
  },
  predictionCard: {
    width: '100%',
    minHeight: 150,
    marginTop: 20,
    borderRadius: 18,
    backgroundColor: COLORS.prediction,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    paddingVertical: 10,
    shadowColor: '#000000',
    shadowOpacity: 0.12,
    shadowOffset: { width: 0, height: 3 },
    shadowRadius: 5,
    elevation: 3,
  },
  predictionInfo: {
    flex: 1,
    paddingRight: 5,
  },
  resultLabel: {
    fontSize: 17,
    color: COLORS.text,
    marginBottom: 5,
  },
  diseaseName: {
    fontSize: 24,
    fontWeight: '600',
    color: COLORS.text,
  },
  donut: {
    width: 132,
    height: 132,
    alignItems: 'center',
    justifyContent: 'center',
  },
  donutCenter: {
    position: 'absolute',
    alignItems: 'center',
  },
  confidenceNumber: {
    fontSize: 24,
    fontWeight: '600',
    color: COLORS.text,
  },
  confidenceLabel: {
    fontSize: 11,
    color: COLORS.text,
    marginTop: 2,
  },
  probabilitiesCard: {
    width: '100%',
    marginTop: 12,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: '#CDD5BF',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingTop: 13,
    paddingBottom: 26,
    shadowColor: '#000000',
    shadowOpacity: 0.06,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
    elevation: 2,
  },
  sectionTitle: {
    color: COLORS.text,
    fontSize: 17,
    marginBottom: 12,
  },
  probabilityItem: {
    marginBottom: 10,
  },
  probabilityHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  className: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '500',
    flex: 1,
  },
  percentage: {
    color: COLORS.text,
    fontSize: 14,
    marginLeft: 8,
  },
  barBackground: {
    width: '100%',
    height: 17,
    backgroundColor: COLORS.barEmpty,
    borderRadius: 12,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    backgroundColor: COLORS.barFilled,
    borderRadius: 12,
  },
  disclaimer: {
    color: COLORS.text,
    opacity: 0.7,
    fontSize: 11,
    lineHeight: 16,
    textAlign: 'center',
    marginTop: 18,
  },
  errorText: {
    color: COLORS.text,
    fontSize: 14,
    marginTop: 25,
    textAlign: 'center',
  },
});
