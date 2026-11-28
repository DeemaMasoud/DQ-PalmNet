
import React, { useEffect, useRef, useState } from 'react';

import {
  View, Text, Image, Animated, Easing,
  Pressable, ScrollView, StyleSheet, ActivityIndicator,
} from 'react-native';

import { useLocalSearchParams, useRouter } from 'expo-router';
import { fetch } from 'expo/fetch';
import {
  File as ExpoFile,
  Paths,
} from 'expo-file-system';import Svg, { Circle } from 'react-native-svg';

import BackButton from '../components/BackButton';

import {
  API_BASE_URL,
  getAdminToken,
} from '../lib/admin-session';

const COLORS = {
  background: '#F9FFEF',
  text: '#0D4318',
  prediction: '#EBFFE2',
  about: '#EBEEEB',
  button: '#408A4F',
  breakdown: '#84B58E',
  filled: '#398248',
  empty: '#C6DECA',
  verification: '#D5E3CF',
};

type DiseaseKey =
  | 'black_scorch'
  | 'dubas_infestation'
  | 'healthy'
  | 'white_scale';

type Prediction = {
  class_key: DiseaseKey;
  class_name: string;
  confidence: number;
  probabilities: Record<string, number>;
  model?: string;
};

const VALID_CLASSES: DiseaseKey[] = [
  'black_scorch',
  'dubas_infestation',
  'healthy',
  'white_scale',
];

const EXPLANATIONS: Record<DiseaseKey, string> = {
  black_scorch:
    'Black Scorch can cause dark brown or black patches on date palm leaves. Affected areas may become dry, damaged, and discolored. As the disease develops, these patches may spread and cause parts of the leaf to die.',
  dubas_infestation:
    'Dubas insects feed on date palm leaves by sucking plant sap. This can cause yellowing, weakening, and sticky honeydew on the leaf surface. Dark fungal growth may also develop where the honeydew collects.',
  white_scale:
    'White Scale appears as small white or pale insects attached to date palm leaves. These insects feed on plant sap and may cause yellow spots, discoloration, and gradual weakening of affected leaves.',
  healthy:
    'Healthy date palm leaves are usually green and have a relatively even color. They show no obvious signs of major discoloration, damage, or insect infestation. Regular inspection is still important to maintain leaf health.',
};

function ConfidenceDonut({
  confidence,
}: {
  confidence: number;
}) {
  const size = 118;
  const stroke = 7;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;

  return (
    <View style={styles.donutContainer}>
      <Svg width={size} height={size}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={COLORS.empty}
          strokeWidth={stroke}
          fill="none"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={COLORS.filled}
          strokeWidth={stroke}
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={
            circumference * (
              1 - Math.max(0, Math.min(100, confidence)) / 100
            )
          }
          rotation={-90}
          origin={`${size / 2}, ${size / 2}`}
          fill="none"
        />
      </Svg>
      <View style={styles.donutCenter}>
        <Text style={styles.donutValue}>
          {Math.round(confidence)}%
        </Text>
        <Text style={styles.donutLabel}>
          Confidence
        </Text>
      </View>
    </View>
  );
}

export default function AdminResultsScreen() {
  const router = useRouter();

  const { imageUri, historyId } = useLocalSearchParams<{
    imageUri?: string;
    historyId?: string;
  }>();

  const isHistory = Boolean(historyId);

  const [prediction, setPrediction] =
    useState<Prediction | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [historyPhotoUri, setHistoryPhotoUri] =
  useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  const scan = useRef(new Animated.Value(0)).current;
  const reveal = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    setPrediction(null);
    setError(null);
    setLoading(true);
    setHistoryPhotoUri(null);
    scan.setValue(0);
    reveal.setValue(0);

    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(scan, {
          toValue: 1,
          duration: 1600,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(scan, {
          toValue: 0,
          duration: 1600,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );

    if (!isHistory) {
      animation.start();
    }

    const loadPrediction = async () => {
      try {
        const adminToken = await getAdminToken();

        if (!adminToken) {
          throw new Error(
            'Admin session missing. Please log in again.'
          );
        }

        if (cancelled) return;
        setToken(adminToken);

        let result: Prediction;

        if (historyId) {
            const response = await fetch(
                `${API_BASE_URL}/history/${historyId}`,
                {
                headers: {
                    Authorization: `Bearer ${adminToken}`,
                },
                signal: controller.signal,
                }
            );

        if (!response.ok) {
            throw new Error(
            response.status === 404
                ? 'This prediction no longer exists.'
                : 'Unable to load the saved prediction.'
            );
        }

        result = (await response.json()) as Prediction;
        const imageResponse = await fetch(
            `${API_BASE_URL}/history/${historyId}/image`,
            {
            headers: {
                Authorization: `Bearer ${adminToken}`,
            },
            signal: controller.signal,
            }
        );

        if (!imageResponse.ok) {
            throw new Error(
            'Unable to load the saved photograph.'
            );
        }

        const contentType =
            imageResponse.headers.get('content-type') ?? '';

        const extension = contentType.includes('png')
            ? 'png'
            : contentType.includes('webp')
            ? 'webp'
            : contentType.includes('heic')
                ? 'heic'
                : contentType.includes('heif')
                ? 'heif'
                : 'jpg';

        const photo = new ExpoFile(
            Paths.cache,
            `dq-palmnet-history-${historyId}.${extension}`
        );

        await photo.write(await imageResponse.bytes());

        if (!cancelled) {
            setHistoryPhotoUri(photo.uri);
        }
        } else {
          if (!imageUri) {
            throw new Error('No image was selected.');
          }

          const imageFile = new ExpoFile(imageUri);

          if (!imageFile.exists) {
            throw new Error(
              'Image file could not be found on your device.'
            );
          }

          if (imageFile.size > 10 * 1024 * 1024) {
            throw new Error(
              'The image is larger than 10 MB.'
            );
          }

          const formData = new FormData();
          formData.append(
            'file',
            imageFile as unknown as Blob
          );

          const response = await fetch(
            `${API_BASE_URL}/predict/admin`,
            {
              method: 'POST',
              body: formData,
              headers: {
                Authorization: `Bearer ${adminToken}`,
              },
              signal: controller.signal,
            }
          );

          if (!response.ok) {
            let detail = `Server returned ${response.status}`;
            try {
              const body = await response.json();
              if (typeof body.detail === 'string') {
                detail = body.detail;
              }
            } catch {
            }
            throw new Error(detail);
          }

          result = (await response.json()) as Prediction;
        }

        if (
          !VALID_CLASSES.includes(result.class_key) ||
          !Number.isFinite(result.confidence) ||
          result.confidence < 0 ||
          result.confidence > 100 ||
          !result.probabilities ||
          VALID_CLASSES.some(key =>
            !Number.isFinite(result.probabilities[key]) ||
            result.probabilities[key] < 0 ||
            result.probabilities[key] > 100
          )
        ) {
          throw new Error(
            'The server returned invalid prediction data.'
          );
        }

        if (!cancelled) {
          setPrediction(result);
        }
      } catch (err) {
        if (cancelled) return;

        const message =
          err instanceof Error
            ? err.message
            : 'An unexpected error occurred.';

        setError(
          message.includes('Network request failed') ||
          message.includes('Failed to fetch')
            ? 'Cannot reach the server. Check Wi-Fi and FastAPI.'
            : message
        );
      } finally {
        if (!cancelled) {
          animation.stop();
          setLoading(false);
          Animated.timing(reveal, {
            toValue: 1,
            duration: 450,
            useNativeDriver: true,
          }).start();
        }
      }
    };

    loadPrediction();

    return () => {
      cancelled = true;
      controller.abort();
      animation.stop();
    };
  }, [imageUri, historyId, attempt, isHistory, scan, reveal]);

  const displayedImage = historyId
    ? historyPhotoUri
    : imageUri;

  const scanY = scan.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 228],
  });

  const openDetails = () => {
    if (!prediction) return;

    router.push({
      pathname: '/details',
      params: { classKey: prediction.class_key },
    });
  };

  const scanAnother = () => {
    router.replace({
      pathname: '/upload',
      params: { source: 'admin' },
    });
  };

  const openBreakdown = () => {
    if (!prediction || !displayedImage) return;

    router.push({
      pathname: '/prediction-breakdown',
      params: {
        imageUri: displayedImage,
        classKey: prediction.class_key,
        confidence: String(prediction.confidence),
        probabilities: JSON.stringify(
          prediction.probabilities
        ),
        historyImage: '0',
      },
    });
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
        <View style={styles.topRow}>
          <BackButton />
          <View style={styles.verifiedCircle}>
            <Image
              source={require('../../assets/images/verified.png')}
              style={styles.verifiedIcon}
              resizeMode="contain"
            />
          </View>
        </View>

        <Text style={styles.header}>
          Prediction Results
        </Text>

        <View style={styles.imageFrame}>
          {displayedImage ? (
            <Image
            source={{ uri: displayedImage }}
            style={styles.photo}
            resizeMode="cover"
            />
          ) : (
            <Text style={styles.noImage}>
              No image selected
            </Text>
          )}

          {loading && !isHistory && (
            <Animated.View
              pointerEvents="none"
              style={[
                styles.scanLine,
                { transform: [{ translateY: scanY }] },
              ]}
            />
          )}
        </View>

        {loading ? (
          <View style={styles.loadingArea}>
            <ActivityIndicator
              size="small"
              color={COLORS.filled}
            />
            <Text style={styles.loadingTitle}>
              {isHistory
                ? 'Loading saved prediction...'
                : 'Analyzing your leaf...'}
            </Text>
          </View>
        ) : error ? (
          <Animated.View
            style={[
              styles.errorArea,
              { opacity: reveal },
            ]}
          >
            <Text style={styles.errorTitle}>
              Unable to load prediction
            </Text>
            <Text style={styles.errorMessage}>
              {error}
            </Text>
            <Pressable
              style={styles.retryButton}
              onPress={() => setAttempt(n => n + 1)}
            >
              <Text style={styles.buttonText}>
                Try Again
              </Text>
            </Pressable>
          </Animated.View>
        ) : prediction ? (
          <Animated.View
            style={[
              styles.results,
              { opacity: reveal },
            ]}
          >
            <View style={styles.predictionCard}>
              <Text style={styles.predictionText}>
                {prediction.class_name}
              </Text>
            </View>

            <View style={styles.analysisRow}>
              <ConfidenceDonut
                confidence={prediction.confidence}
              />
              <View style={styles.divider} />
              <View style={styles.explanationArea}>
                <Text style={styles.sectionTitle}>
                  Explanation
                </Text>
                <Text style={styles.explanationText}>
                  {EXPLANATIONS[prediction.class_key]}
                </Text>
              </View>
            </View>

            {prediction.confidence < 50 && (
              <View style={styles.warningBox}>
                <Text style={styles.warningText}>
                  Low confidence. Try taking a clearer
                  photograph of a single date palm leaf
                  in good lighting.
                </Text>
              </View>
            )}

            <Pressable
              style={styles.aboutCard}
              onPress={openDetails}
            >
              <View style={styles.aboutContent}>
                <View style={styles.aboutHeading}>
                  <Image
                    source={require('../../assets/images/palm.png')}
                    style={styles.palm}
                    resizeMode="contain"
                  />
                  <Text style={styles.aboutTitle}>
                    About {prediction.class_name}
                  </Text>
                </View>
                <Text
                  style={styles.aboutDescription}
                  numberOfLines={2}
                >
                  View symptoms, possible causes,
                  and treatment information.
                </Text>
              </View>
              <Image
                source={require('../../assets/images/next.png')}
                style={styles.next}
                resizeMode="contain"
              />
            </Pressable>

            <Pressable
              style={styles.scanButton}
              onPress={scanAnother}
            >
              <Image
                source={require('../../assets/images/rotate-right.png')}
                style={styles.rotate}
                resizeMode="contain"
              />
              <Text style={styles.buttonText}>
                Scan Another Leaf
              </Text>
            </Pressable>

            <Pressable
              style={styles.breakdownButton}
              onPress={openBreakdown}
            >
              <Image
                source={require('../../assets/images/diagram.png')}
                style={styles.diagramIcon}
                resizeMode="contain"
              />
              <Text style={styles.buttonText}>
                Prediction Breakdown
              </Text>
            </Pressable>

            <Text style={styles.disclaimer}>
              Results are for guidance only and should
              not replace professional agricultural
              inspection.
            </Text>
          </Animated.View>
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
    width: 210,
    height: 210,
    bottom: -65,
    left: -165,
    opacity: 0.55,
    tintColor: '#8ABB94',
  },
  content: {
    flexGrow: 1,
    paddingTop: 55,
    paddingHorizontal: 24,
    paddingBottom: 35,
    alignItems: 'center',
  },
  topRow: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  verifiedCircle: {
    width: 58,
    height: 57,
    borderRadius: 29,
    backgroundColor: COLORS.verification,
    alignItems: 'center',
    justifyContent: 'center',
  },
  verifiedIcon: {
    width: 40,
    height: 40,
  },
  header: {
    fontSize: 28,
    fontWeight: '600',
    color: COLORS.text,
    textAlign: 'center',
    marginBottom: 21,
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
  noImage: {
    color: COLORS.text,
    textAlign: 'center',
    marginTop: 100,
  },
  scanLine: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 7,
    backgroundColor: '#A2F5B4',
    shadowColor: '#40EF74',
    shadowOpacity: 1,
    shadowRadius: 15,
    elevation: 8,
  },
  loadingArea: {
    alignItems: 'center',
    width: '100%',
    marginTop: 50,
    gap: 12,
  },
  loadingTitle: {
    color: COLORS.text,
    fontSize: 19,
    fontWeight: '600',
  },
  results: {
    width: '100%',
    alignItems: 'center',
  },
  predictionCard: {
    width: '100%',
    minHeight: 72,
    marginTop: 19,
    borderRadius: 17,
    backgroundColor: COLORS.prediction,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 14,
    shadowColor: '#000000',
    shadowOpacity: 0.1,
    shadowOffset: { width: 0, height: 3 },
    shadowRadius: 4,
    elevation: 3,
  },
  predictionText: {
    color: COLORS.text,
    fontSize: 25,
    fontWeight: '600',
    textAlign: 'center',
  },
  analysisRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
    marginBottom: 18,
  },
  donutContainer: {
    width: 118,
    height: 118,
    alignItems: 'center',
    justifyContent: 'center',
  },
  donutCenter: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  donutValue: {
    color: COLORS.text,
    fontSize: 23,
    fontWeight: '600',
  },
  donutLabel: {
    color: COLORS.text,
    fontSize: 10,
    marginTop: 2,
  },
  divider: {
    width: 1,
    height: 118,
    backgroundColor: '#BFD7C3',
    marginHorizontal: 13,
  },
  explanationArea: {
    flex: 1,
  },
  sectionTitle: {
    fontSize: 19,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 5,
  },
  explanationText: {
    fontSize: 11,
    lineHeight: 16,
    color: COLORS.text,
  },
  warningBox: {
    width: '100%',
    padding: 12,
    marginBottom: 15,
    borderRadius: 12,
    backgroundColor: '#FFF2D8',
  },
  warningText: {
    color: '#0D4318',
    fontSize: 12,
    lineHeight: 18,
  },
  aboutCard: {
    width: '100%',
    minHeight: 95,
    borderRadius: 17,
    backgroundColor: COLORS.about,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    shadowColor: '#000000',
    shadowOpacity: 0.12,
    shadowOffset: { width: 0, height: 3 },
    shadowRadius: 5,
    elevation: 3,
  },
  aboutContent: {
    flex: 1,
  },
  aboutHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  palm: {
    width: 23,
    height: 23,
  },
  aboutTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: COLORS.text,
    flexShrink: 1,
  },
  aboutDescription: {
    fontSize: 12,
    lineHeight: 18,
    color: COLORS.text,
    marginLeft: 27,
    marginTop: 4,
  },
  next: {
    width: 35,
    height: 35,
    marginLeft: 8,
  },
  scanButton: {
    width: '88%',
    minHeight: 49,
    marginTop: 21,
    borderRadius: 14,
    backgroundColor: COLORS.button,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    elevation: 3,
  },
  breakdownButton: {
    width: '88%',
    minHeight: 49,
    marginTop: 12,
    borderRadius: 14,
    backgroundColor: COLORS.breakdown,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    elevation: 3,
  },
  rotate: {
    width: 24,
    height: 24,
  },
  diagramIcon: {
    width: 34,
    height: 34,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 17,
  },
  disclaimer: {
    color: '#0D4318',
    opacity: 0.7,
    fontSize: 11,
    lineHeight: 16,
    textAlign: 'center',
    marginTop: 20,
    paddingHorizontal: 15,
  },
  errorArea: {
    width: '100%',
    alignItems: 'center',
    marginTop: 38,
  },
  errorTitle: {
    color: COLORS.text,
    fontSize: 19,
    fontWeight: '600',
  },
  errorMessage: {
    color: COLORS.text,
    textAlign: 'center',
    lineHeight: 21,
    fontSize: 14,
    marginTop: 12,
  },
  retryButton: {
    marginTop: 22,
    backgroundColor: COLORS.button,
    borderRadius: 12,
    paddingVertical: 13,
    paddingHorizontal: 30,
  },
});
