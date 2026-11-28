
import React, {
  useCallback,
  useRef,
  useState,
} from 'react';

import {
  View,
  Text,
  Image,
  Pressable,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';

import {
  useRouter,
  useFocusEffect,
  useLocalSearchParams,
} from 'expo-router';

import {
  CameraView,
  useCameraPermissions,
} from 'expo-camera';

import * as ImagePicker from 'expo-image-picker';

import BackButton from '../components/BackButton';

export default function UploadScreen() {
  const router = useRouter();
  const { source } = useLocalSearchParams<{
    source?: string;
  }>();

  const isAdminFlow = source === 'admin';

  const cameraRef = useRef<CameraView>(null);

  const [permission, requestPermission] =
    useCameraPermissions();

  const [isFocused, setIsFocused] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const [openingGallery, setOpeningGallery] = useState(false);

  const [cameraError, setCameraError] =
    useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      setIsFocused(true);
      setCameraReady(false);
      setCameraError(null);

      return () => {
        setIsFocused(false);
        setCameraReady(false);
      };
    }, [])
  );

  const openResults = (uri: string) => {
    setIsFocused(false);

    if (isAdminFlow) {
      router.push({
        pathname: '/admin-results',
        params: {
          imageUri: uri,
        },
      });
    } else {
      router.push({
        pathname: '/results',
        params: {
          imageUri: uri,
        },
      });
    }
  };

  const takePhoto = async () => {
    if (capturing || openingGallery) return;

    if (!permission?.granted) {
      const result = await requestPermission();

      if (!result.granted) {
        Alert.alert(
          'Camera Access Required',
          'Please enable camera access in your iPhone settings.'
        );
      }

      return;
    }

    if (!cameraReady || !cameraRef.current) {
      Alert.alert(
        'Camera Loading',
        'The camera is not ready yet.'
      );
      return;
    }

    setCapturing(true);

    try {
      const photo =
        await cameraRef.current.takePictureAsync({
          quality: 0.95,
          skipProcessing: false,
        });

      if (photo?.uri) {
        openResults(photo.uri);
      }
    } catch (error) {
      console.error('Capture error:', error);

      Alert.alert(
        'Camera Error',
        'Unable to capture the image.'
      );
    } finally {
      setCapturing(false);
    }
  };

  const chooseGallery = async () => {
    if (capturing || openingGallery) return;

    setOpeningGallery(true);

    try {
      const result =
        await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ['images'],
          allowsEditing: false,
          allowsMultipleSelection: false,
          quality: 1,
        });

      if (
        !result.canceled &&
        result.assets.length > 0
      ) {
        openResults(result.assets[0].uri);
      }
    } catch (error) {
      console.error('Gallery error:', error);

      Alert.alert(
        'Gallery Error',
        'Unable to select the image.'
      );
    } finally {
      setOpeningGallery(false);
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.backContainer}>
          <BackButton />
        </View>

        <Text style={styles.title}>
          Upload Image
        </Text>

        <Text style={styles.subtitle}>
          Position a date palm leaf inside the frame
        </Text>
        <View style={styles.cameraArea}>
          {permission?.granted && isFocused ? (
            <>
              <CameraView
                ref={cameraRef}
                style={styles.camera}
                facing="back"
                mode="picture"
                active={isFocused && !openingGallery}
                onCameraReady={() => {
                  setCameraReady(true);
                  setCameraError(null);
                  console.log('Camera is ready');
                }}
                onMountError={(error) => {
                  setCameraError(error.message);
                  console.error(
                    'Camera mount error:',
                    error.message
                  );
                }}
              />

              <View
                pointerEvents="none"
                style={styles.cameraOverlay}
              >
                <View
                  style={[
                    styles.corner,
                    styles.topLeft,
                  ]}
                />

                <View
                  style={[
                    styles.corner,
                    styles.topRight,
                  ]}
                />

                <View
                  style={[
                    styles.corner,
                    styles.bottomLeft,
                  ]}
                />

                <View
                  style={[
                    styles.corner,
                    styles.bottomRight,
                  ]}
                />
              </View>

              {!cameraReady && !cameraError && (
                <View
                  pointerEvents="none"
                  style={styles.loadingOverlay}
                >
                  <ActivityIndicator
                    size="large"
                    color="#65A472"
                  />
                </View>
              )}

              {cameraError && (
                <View style={styles.errorOverlay}>
                  <Text style={styles.errorText}>
                    {cameraError}
                  </Text>
                </View>
              )}
            </>
          ) : (
            <View style={styles.permissionContainer}>
              <Image
                source={require('../../assets/images/photo-camera.png')}
                style={styles.permissionIcon}
                resizeMode="contain"
              />

              <Text style={styles.permissionText}>
                {permission?.granted
                  ? 'Starting camera...'
                  : 'Camera access is required'}
              </Text>

              {!permission?.granted && (
                <Pressable
                  style={styles.permissionButton}
                  onPress={requestPermission}
                >
                  <Text style={styles.permissionButtonText}>
                    Enable Camera
                  </Text>
                </Pressable>
              )}
            </View>
          )}
          <View
            pointerEvents="none"
            style={styles.dashedFrame}
          />
        </View>

        <Text style={styles.hint}>
          Keep the leaf visible and well-lit
        </Text>
        <Pressable
          style={({ pressed }) => [
            styles.takeButton,
            pressed && styles.pressed,
          ]}
          onPress={takePhoto}
          disabled={capturing || openingGallery}
        >
          <Image
            source={require('../../assets/images/photo-camera.png')}
            style={styles.cameraIcon}
            resizeMode="contain"
          />

          <Text style={styles.takeText}>
            {capturing
              ? 'Capturing...'
              : 'Take Photo'}
          </Text>
        </Pressable>
        <View style={styles.separator}>
          <View style={styles.line} />

          <Text style={styles.orText}>OR</Text>

          <View style={styles.line} />
        </View>
        <Pressable
          style={({ pressed }) => [
            styles.galleryButton,
            pressed && styles.pressed,
          ]}
          onPress={chooseGallery}
          disabled={capturing || openingGallery}
        >
          <Image
            source={require('../../assets/images/gallery.png')}
            style={styles.galleryIcon}
            resizeMode="contain"
          />

          <Text style={styles.galleryText}>
            Choose from Gallery
          </Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FFEF',
  },

  content: {
    flexGrow: 1,
    paddingTop: 60,
    paddingHorizontal: 24,
    paddingBottom: 35,
    alignItems: 'center',
  },

  backContainer: {
    alignSelf: 'flex-start',
    marginBottom: 14,
  },

  title: {
    fontSize: 28,
    fontWeight: '600',
    color: '#0D4318',
    marginBottom: 10,
  },

  subtitle: {
    color: '#477550',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 24,
  },

  cameraArea: {
    width: '100%',
    height: 265,
    position: 'relative',
    backgroundColor: '#E5F2E2',
  },
  camera: {
    width: '100%',
    height: '100%',
  },

  dashedFrame: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    borderColor: '#65A472',
    borderWidth: 2,
    borderStyle: 'dashed',
    borderRadius: 20,
  },

  cameraOverlay: {
    position: 'absolute',
    top: '12%',
    bottom: '12%',
    left: '12%',
    right: '12%',
  },

  corner: {
    position: 'absolute',
    width: 28,
    height: 28,
    borderWidth: 3,
    borderColor: '#FFFFFF',
  },

  topLeft: {
    top: 0,
    left: 0,
    borderBottomWidth: 0,
    borderRightWidth: 0,
    borderTopLeftRadius: 6,
  },

  topRight: {
    top: 0,
    right: 0,
    borderBottomWidth: 0,
    borderLeftWidth: 0,
    borderTopRightRadius: 6,
  },

  bottomLeft: {
    bottom: 0,
    left: 0,
    borderTopWidth: 0,
    borderRightWidth: 0,
    borderBottomLeftRadius: 6,
  },

  bottomRight: {
    bottom: 0,
    right: 0,
    borderTopWidth: 0,
    borderLeftWidth: 0,
    borderBottomRightRadius: 6,
  },

  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
  },

  errorOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#E5F2E2',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 15,
  },

  errorText: {
    color: '#0D4318',
    textAlign: 'center',
  },

  permissionContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  permissionIcon: {
    width: 50,
    height: 50,
  },

  permissionText: {
    color: '#477550',
    fontSize: 14,
    marginTop: 12,
  },

  permissionButton: {
    backgroundColor: '#408A4F',
    paddingHorizontal: 23,
    paddingVertical: 12,
    borderRadius: 10,
    marginTop: 15,
  },

  permissionButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
  },

  hint: {
    fontSize: 12,
    color: '#64856B',
    marginTop: 12,
  },

  takeButton: {
    width: 215,
    height: 79,
    backgroundColor: '#65A472',
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 28,
  },

  cameraIcon: {
    width: 38,
    height: 38,
  },

  takeText: {
    fontSize: 19,
    color: '#FFFFFF',
  },

  separator: {
    width: '90%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginTop: 43,
    marginBottom: 34,
  },

  line: {
    flex: 1,
    height: 1,
    backgroundColor: '#B6D5B8',
  },

  orText: {
    fontSize: 13,
    color: '#6B9473',
  },

  galleryButton: {
    width: '100%',
    height: 61,
    backgroundColor: '#408A4F',
    borderRadius: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },

  galleryIcon: {
    width: 32,
    height: 32,
  },

  galleryText: {
    fontSize: 18,
    color: '#FFFFFF',
  },

  pressed: {
    opacity: 0.8,
    transform: [{ scale: 0.98 }],
  },
});
