
import React from 'react';
import {
  View,
  Text,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
} from 'react-native';

import {
  useLocalSearchParams,
  useRouter,
} from 'expo-router';

import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import BackButton from '../components/BackButton';

const COLORS = {
  background: '#F9FFEF',
  header: '#0D4318',
  text: '#1C5528',
  diseaseCard: '#EBFFE2',
  detailCard: '#FCFFFB',
  symptomsCircle: '#C2DFC8',
  causesCircle: '#F2ECB3',
  treatmentCircle: '#71D585',
  button: '#408A4F',
};

const DISEASES = {
  black_scorch: {
    name: 'Black Scorch',
    image: require('../../assets/images/black-scorch-sample.jpg'),

    description:
      'A serious fungal disease that can cause dark, scorched-looking areas on date palm leaves and other tissues.',

    symptoms: [
      'Dark brown or black lesions on leaves.',
      'Drying or death of affected tissues.',
      'Scorched appearance of leaf stalks.',
      'Possible damage to the growing bud.',
    ],

    causes: [
      'Infection by fungi associated with black scorch.',
      'Spread through contaminated plant material.',
      'Entry through wounds or damaged tissues.',
    ],

    treatment: [
      'Remove severely infected material carefully.',
      'Disinfect pruning tools between palms.',
      'Avoid unnecessary injuries to the palm.',
      'Seek agricultural guidance for severe infections.',
    ],
  },

  dubas_infestation: {
    name: 'Dubas Infestation',
    image: require('../../assets/images/dubas-sample.jpg'),

    description:
      'An infestation by the Dubas bug, a sap-feeding insect that weakens date palms and produces sticky honeydew.',

    symptoms: [
      'Sticky honeydew on leaves and nearby surfaces.',
      'Black sooty mould developing on leaflets.',
      'Yellowing or drying of affected leaflets.',
      'Reduced growth following heavy infestations.',
    ],

    causes: [
      'Feeding by the Dubas bug (Ommatissus lybicus).',
      'Increasing populations of nymphs and adults.',
      'Repeated or uncontrolled pest infestations.',
    ],

    treatment: [
      'Inspect leaf undersides for the pest.',
      'Monitor infestation levels regularly.',
      'Use locally recommended integrated pest management.',
      'Consult agricultural specialists before pesticide use.',
    ],
  },

  healthy: {
    name: 'Healthy',
    image: require('../../assets/images/healthy-sample.png'),

    description:
      'The date palm leaf shows no disease or infestation identified within the model’s supported categories.',

    symptoms: [
      'Generally green, intact leaf tissue.',
      'No obvious extensive scorching.',
      'No clearly visible heavy pest infestation.',
    ],

    causes: [
      'Normal growth and leaf development.',
      'Suitable irrigation and soil conditions.',
      'Adequate nutrition and routine palm care.',
    ],

    treatment: [
      'Continue regular observation of the palm.',
      'Maintain appropriate watering and nutrition.',
      'Inspect leaves periodically for pests.',
      'Remove dead material using clean tools.',
    ],
  },

  white_scale: {
    name: 'White Scale',
    image: require('../../assets/images/white-scale-sample.jpg'),

    description:
      'An infestation of scale insects that attach to date palm tissues and feed on plant sap.',

    symptoms: [
      'Small whitish or grey scale coverings.',
      'Pale or yellow spots on affected leaflets.',
      'Heavy infestations covering leaf surfaces.',
      'Weakening of the palm over time.',
    ],

    causes: [
      'White date scale insects on palm tissues.',
      'Sap feeding by developing scale insects.',
      'Spread from infested plant material.',
    ],

    treatment: [
      'Inspect leaflets and affected plant parts.',
      'Monitor new growth for scale insects.',
      'Encourage suitable biological control.',
      'Seek local advice for approved scale management.',
    ],
  },
};

type DiseaseKey = keyof typeof DISEASES;

const DISEASE_KEYS: DiseaseKey[] = [
  'black_scorch',
  'dubas_infestation',
  'healthy',
  'white_scale',
];

function InformationCard({
  title,
  items,
  type,
}: {
  title: string;
  items: string[];
  type: 'symptoms' | 'causes' | 'treatment';
}) {
  const circleColor =
    type === 'symptoms'
      ? COLORS.symptomsCircle
      : type === 'causes'
        ? COLORS.causesCircle
        : COLORS.treatmentCircle;

  return (
    <View style={styles.informationCard}>
      <View
        style={[
          styles.circle,
          { backgroundColor: circleColor },
        ]}
      >
        {type === 'symptoms' ? (
          <Image
            source={require('../../assets/images/leaf.png')}
            style={styles.symptomIcon}
            resizeMode="contain"
          />
        ) : type === 'causes' ? (
          <Text style={styles.questionMark}>?</Text>
        ) : (
          <Image
            source={require('../../assets/images/regeneration.png')}
            style={styles.treatmentIcon}
            resizeMode="contain"
          />
        )}
      </View>

      <View style={styles.informationContent}>
        <Text style={styles.informationTitle}>
          {title}
        </Text>

        {items.map((item, index) => (
          <View
            key={`${type}-${index}`}
            style={styles.bulletRow}
          >
            <View style={styles.bullet} />
            <Text style={styles.bulletText}>
              {item}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

export default function DetailsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const { classKey } = useLocalSearchParams<{
    classKey?: string;
  }>();
  const validClass =
    typeof classKey === 'string' &&
    Object.prototype.hasOwnProperty.call(
      DISEASES,
      classKey
    );

  const [previewClass, setPreviewClass] =
    React.useState<DiseaseKey>('black_scorch');

  const selectedKey: DiseaseKey = validClass
    ? (classKey as DiseaseKey)
    : previewClass;

  const disease = DISEASES[selectedKey];

  const scanAgain = () => {
    router.replace('/upload');
  };

  return (
    <View style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.backContainer}>
          <BackButton />
        </View>

        <Text style={styles.header}>
          Disease Details
        </Text>
        {!validClass && (
          <View style={styles.previewSection}>
            <Text style={styles.previewLabel}>
              Class information preview
            </Text>

            <View style={styles.previewOptions}>
              {DISEASE_KEYS.map((key) => (
                <Pressable
                  key={key}
                  onPress={() => setPreviewClass(key)}
                  style={[
                    styles.previewOption,
                    selectedKey === key &&
                      styles.previewOptionSelected,
                  ]}
                >
                  <Text
                    style={[
                      styles.previewOptionText,
                      selectedKey === key &&
                        styles.previewOptionTextSelected,
                    ]}
                  >
                    {DISEASES[key].name}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        )}

        <Image
          source={disease.image}
          style={styles.sampleImage}
          resizeMode="cover"
        />
        <View style={styles.diseaseCard}>
          <View style={styles.diseaseHeading}>
            <Image
              source={require('../../assets/images/tropical-leaves.png')}
              style={styles.palmIcon}
              resizeMode="contain"
            />

            <Text style={styles.diseaseName}>
              {disease.name}
            </Text>
          </View>

          <Text style={styles.diseaseDescription}>
            {disease.description}
          </Text>
        </View>
        <InformationCard
          title="Symptoms"
          items={disease.symptoms}
          type="symptoms"
        />
        <InformationCard
          title="Possible Causes"
          items={disease.causes}
          type="causes"
        />
        <InformationCard
          title="Treatment"
          items={disease.treatment}
          type="treatment"
        />

        <Text style={styles.disclaimer}>
          Educational guidance only. Confirm suspected
          diseases or pests with an agricultural specialist.
        </Text>
      </ScrollView>
      <View
        style={[
          styles.footer,
          { paddingBottom: Math.max(insets.bottom, 16) },
        ]}
      >
        <LinearGradient
          colors={[
            'rgba(249,255,239,0)',
            'rgba(249,255,239,0.85)',
            '#F9FFEF',
            '#F9FFEF',
          ]}
          locations={[0, 0.3, 0.65, 1]}
          style={StyleSheet.absoluteFillObject}
          pointerEvents="none"
        />

        <Pressable
          onPress={scanAgain}
          style={({ pressed }) => [
            styles.scanButton,
            pressed && styles.pressed,
          ]}
        >
          <Image
            source={require('../../assets/images/rotate-right.png')}
            style={styles.rotateIcon}
            resizeMode="contain"
          />

          <Text style={styles.scanText}>
            Scan Another Leaf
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

  scrollContent: {
    paddingTop: 60,
    paddingHorizontal: 24,
    paddingBottom: 165,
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
    marginBottom: 22,
  },

  previewSection: {
    width: '100%',
    marginBottom: 18,
  },

  previewLabel: {
    fontSize: 12,
    color: '#658C6B',
    textAlign: 'center',
    marginBottom: 9,
  },

  previewOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 7,
  },

  previewOption: {
    paddingHorizontal: 11,
    paddingVertical: 8,
    backgroundColor: '#E5F1E1',
    borderRadius: 12,
  },

  previewOptionSelected: {
    backgroundColor: COLORS.button,
  },

  previewOptionText: {
    color: COLORS.text,
    fontSize: 12,
  },

  previewOptionTextSelected: {
    color: '#FFFFFF',
  },

  sampleImage: {
    width: '100%',
    height: 215,
    borderRadius: 17,
    backgroundColor: '#E5F1E1',
  },

  diseaseCard: {
    width: '100%',
    backgroundColor: COLORS.diseaseCard,
    borderRadius: 17,
    padding: 17,
    marginTop: 19,
    marginBottom: 16,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 5,
    elevation: 3,
  },

  diseaseHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginBottom: 8,
  },

  palmIcon: {
    width: 28,
    height: 28,
  },

  diseaseName: {
    fontSize: 22,
    fontWeight: '600',
    color: COLORS.text,
    flexShrink: 1,
  },

  diseaseDescription: {
    color: COLORS.text,
    fontSize: 13,
    lineHeight: 21,
  },

  informationCard: {
    width: '100%',
    backgroundColor: COLORS.detailCard,
    flexDirection: 'row',
    padding: 14,
    borderRadius: 18,
    marginBottom: 12,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.11,
    shadowRadius: 5,
    elevation: 3,
    gap: 12,
  },

  circle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },

  symptomIcon: {
    width: 24,
    height: 24,
  },

  treatmentIcon: {
    width: 30,
    height: 30,
  },

  questionMark: {
    fontFamily: 'System',
    fontSize: 29,
    fontWeight: '400',
    color: '#B98329',
    textAlign: 'center',
  },

  informationContent: {
    flex: 1,
  },

  informationTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 6,
  },

  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 5,
    gap: 8,
  },

  bullet: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: COLORS.text,
    marginTop: 7,
    flexShrink: 0,
  },

  bulletText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
    color: COLORS.text,
  },

  disclaimer: {
    color: '#6F8B75',
    fontSize: 11,
    lineHeight: 17,
    textAlign: 'center',
    marginTop: 7,
  },

  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingTop: 44,
    paddingHorizontal: 45,
    alignItems: 'center',
  },

  scanButton: {
    width: '100%',
    minHeight: 48,
    backgroundColor: COLORS.button,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 10,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.13,
    shadowRadius: 5,
    elevation: 4,
  },

  rotateIcon: {
    width: 24,
    height: 24,
  },

  scanText: {
    color: '#FFFFFF',
    fontSize: 17,
  },

  pressed: {
    opacity: 0.8,
    transform: [{ scale: 0.98 }],
  },
});
