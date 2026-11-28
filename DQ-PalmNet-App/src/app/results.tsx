import React, { useEffect, useRef, useState } from 'react';

import {
  View,
  Text,
  Image,
  Animated,
  Easing,
  Pressable,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';

import {
  useLocalSearchParams,
  useRouter,
} from 'expo-router';

import { fetch } from 'expo/fetch';
import { File as ExpoFile } from 'expo-file-system';
import BackButton from '../components/BackButton';

const API_URL = 'http://192.168.100.20:8000/predict';

const COLORS = {
  background: '#F9FFEF',
  header: '#0D4318',
  text: '#1C5528',
  prediction: '#EBFFE2',
  about: '#EBEEEB',
  button: '#408A4F',
  filled: '#398248',
  empty: '#C6DECA',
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
  model: string;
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

export default function ResultsScreen() {
  const router = useRouter();

  const { imageUri } = useLocalSearchParams<{
    imageUri?: string;
  }>();

  const [prediction, setPrediction] =
    useState<Prediction | null>(null);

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

    animation.start();

    const sendImage = async () => {
      if (!imageUri) {
        setError('No image was selected.');
        setLoading(false);
        animation.stop();
        return;
      }

      try {
        const imageFile = new ExpoFile(imageUri);

        if (!imageFile.exists) {
          throw new Error(
            'Image file could not be found on your device.'
          );
        }

        if (imageFile.size > 10 * 1024 * 1024) {
          throw new Error(
            'The image is larger than 10 MB. Choose a smaller photograph.'
          );
        }

        const formData = new FormData();

        formData.append(
          'file',
          imageFile as unknown as Blob
        );

        const response = await fetch(API_URL, {
          method: 'POST',
          body: formData,
          signal: controller.signal,
        });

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

        const result =
          (await response.json()) as Prediction;

        if (
          !VALID_CLASSES.includes(result.class_key) ||
          typeof result.confidence !== 'number' ||
          !Number.isFinite(result.confidence) ||
          result.confidence < 0 ||
          result.confidence > 100
        ) {
          throw new Error(
            'The server returned an invalid prediction.'
          );
        }

        if (!cancelled) {
          setPrediction(result);
        }
      } catch (err) {
        if (cancelled) return;

        console.error('Prediction request error:', err);

        const message =
          err instanceof Error
            ? err.message
            : 'An unexpected error occurred.';

        setError(
          message.includes('Network request failed')
            ? 'Cannot reach the AI server. Check that your iPhone and laptop are on the same Wi-Fi and FastAPI is running.'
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

    sendImage();

    return () => {
      cancelled = true;
      controller.abort();
      animation.stop();
    };
  }, [imageUri, attempt, scan, reveal]);

  const scanY = scan.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 228],
  });

  const openDetails = () => {
    if (!prediction) return;

    router.push({
      pathname: '/details',
      params: {
        classKey: prediction.class_key,
      },
    });
  };

  const scanAnother = () => {
    router.replace('/upload');
  };

  const explanation = prediction
    ? EXPLANATIONS[prediction.class_key]
    : '';

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.backContainer}>
          <BackButton />
        </View>
        <Text style={styles.header}>
          Prediction Results
        </Text>
        <View style={styles.imageFrame}>
          {imageUri ? (
            <Image
              source={{ uri: imageUri }}
              style={styles.photo}
              resizeMode="cover"
            />
          ) : (
            <Text style={styles.noImage}>
              No image selected
            </Text>
          )}

          {loading && (
            <Animated.View
              pointerEvents="none"
              style={[
                styles.scanLine,
                {
                  transform: [
                    { translateY: scanY },
                  ],
                },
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
              Analyzing your leaf...
            </Text>

            <Text style={styles.loadingCaption}>
              Checking your photograph
            </Text>

            <View style={styles.progressTrack}>
              <Animated.View
                style={[
                  styles.progressBar,
                  {
                    transform: [
                      {
                        translateX: scan.interpolate({
                          inputRange: [0, 1],
                          outputRange: [0, 180],
                        }),
                      },
                    ],
                  },
                ]}
              />
            </View>
          </View>
        ) : error ? (
          <Animated.View
            style={[
              styles.errorArea,
              { opacity: reveal },
            ]}
          >
            <Text style={styles.errorTitle}>
              Unable to analyze image
            </Text>

            <Text style={styles.errorMessage}>
              {error}
            </Text>

            <Pressable
              style={({ pressed }) => [
                styles.retryButton,
                pressed && styles.pressed,
              ]}
              onPress={() => setAttempt(n => n + 1)}
            >
              <Text style={styles.retryText}>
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
            <View style={styles.explanationArea}>
              <Text style={styles.sectionTitle}>
                Explanation
              </Text>

              <Text style={styles.explanationText}>
                {explanation}
              </Text>
            </View>
            {prediction.confidence < 50 && (
              <View style={styles.warningBox}>
                <Text style={styles.warningText}>
                  This result is uncertain. Try taking
                  a clearer photograph of a single
                  date palm leaf in good lighting.
                </Text>
              </View>
            )}
            <Pressable
              style={({ pressed }) => [
                styles.aboutCard,
                pressed && styles.pressed,
              ]}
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
              style={({ pressed }) => [
                styles.scanButton,
                pressed && styles.pressed,
              ]}
              onPress={scanAnother}
            >
              <Image
                source={require('../../assets/images/rotate-right.png')}
                style={styles.rotate}
                resizeMode="contain"
              />

              <Text style={styles.scanText}>
                Scan Another Leaf
              </Text>
            </Pressable>

            <Text style={styles.disclaimer}>
              Results are for guidance only and
              should not replace professional
              agricultural inspection.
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

  content: {
    flexGrow: 1,
    paddingTop: 60,
    paddingHorizontal: 24,
    paddingBottom: 40,
    alignItems: 'center',
  },

  backContainer: {
    alignSelf: 'flex-start',
    marginBottom: 16,
  },

  header: {
    fontSize: 28,
    fontWeight: '600',
    color: COLORS.header,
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
    shadowOffset: {
      width: 0,
      height: 3,
    },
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
    fontSize: 21,
    fontWeight: '600',
    color: COLORS.text,
  },

  loadingCaption: {
    fontSize: 13,
    color: '#61876A',
    textAlign: 'center',
  },

  progressTrack: {
    width: 230,
    height: 5,
    marginTop: 15,
    borderRadius: 5,
    backgroundColor: COLORS.empty,
    overflow: 'hidden',
  },

  progressBar: {
    width: 50,
    height: 5,
    backgroundColor: COLORS.filled,
    borderRadius: 5,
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
    shadowOpacity: 0.10,
    shadowOffset: {
      width: 0,
      height: 3,
    },
    shadowRadius: 4,
    elevation: 3,
  },

  predictionText: {
    fontSize: 25,
    fontWeight: '600',
    color: COLORS.text,
    textAlign: 'center',
  },

  explanationArea: {
    width: '100%',
    paddingHorizontal: 15,
    marginTop: 22,
    marginBottom: 28,
  },

  sectionTitle: {
    fontSize: 21,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 7,
  },

  explanationText: {
    color: COLORS.text,
    fontSize: 14,
    lineHeight: 22,
    textAlign: 'left',
  },

  warningBox: {
    width: '100%',
    padding: 13,
    marginBottom: 20,
    borderRadius: 12,
    backgroundColor: '#FFF2D8',
  },

  warningText: {
    color: '#785522',
    fontSize: 13,
    lineHeight: 19,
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
    shadowOffset: {
      width: 0,
      height: 3,
    },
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
    shadowColor: '#000000',
    shadowOpacity: 0.12,
    shadowOffset: {
      width: 0,
      height: 3,
    },
    shadowRadius: 4,
    elevation: 3,
  },

  rotate: {
    width: 24,
    height: 24,
  },

  scanText: {
    color: '#FFFFFF',
    fontSize: 17,
  },

  disclaimer: {
    color: '#748B76',
    fontSize: 11,
    lineHeight: 16,
    textAlign: 'center',
    marginTop: 22,
    paddingHorizontal: 15,
  },

  errorArea: {
    width: '100%',
    alignItems: 'center',
    marginTop: 38,
  },

  errorTitle: {
    color: '#A13E35',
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

  retryText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },

  pressed: {
    opacity: 0.8,
    transform: [{ scale: 0.98 }],
  },
});
