
import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';

import {
  View,
  Text,
  TextInput,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Alert,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';

import {
  useFocusEffect,
  useRouter,
} from 'expo-router';

import { fetch } from 'expo/fetch';
import { Ionicons } from '@expo/vector-icons';

import {
  API_BASE_URL,
  getAdminToken,
} from '../lib/admin-session';

type DiseaseKey =
  | 'black_scorch'
  | 'dubas_infestation'
  | 'white_scale'
  | 'healthy';

type HistoryRecord = {
  id: number;
  created_at: string;
  user_type: 'User' | 'Admin';
  class_key: DiseaseKey;
  class_name: string;
  confidence: number;
};

type UserFilter = 'All' | 'User' | 'Admin';
type SortOrder = 'newest' | 'oldest';

const COLORS = {
  background: '#F9FFEF',
  text: '#0D4318',
  iconBox: '#D5E3CF',
  iconBorder: '#B9D4AD',
  confidence: '#E8FFDE',
  delete: '#D42222',
};

const DISEASES: Array<{
  key: DiseaseKey | 'all';
  label: string;
}> = [
  { key: 'all', label: 'All Diseases' },
  { key: 'black_scorch', label: 'Black Scorch' },
  { key: 'dubas_infestation', label: 'Dubas Infestation' },
  { key: 'white_scale', label: 'White Scale' },
  { key: 'healthy', label: 'Healthy' },
];

function formatDate(date: string): string {
  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) {
    return date;
  }

  return parsed.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export default function PredictionHistoryScreen() {
  const router = useRouter();

  const [records, setRecords] = useState<HistoryRecord[]>([]);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [diseaseFilter, setDiseaseFilter] =
    useState<DiseaseKey | 'all'>('all');
  const [userFilter, setUserFilter] =
    useState<UserFilter>('All');
  const [sortOrder, setSortOrder] =
    useState<SortOrder>('newest');

  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] =
    useState<number[]>([]);
  const [deleting, setDeleting] = useState(false);

  const loadHistory = useCallback(async (
    isRefresh = false
  ) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError('');

    try {
      const adminToken = await getAdminToken();

      if (!adminToken) {
        router.replace('/admin-login');
        return;
      }

      setToken(adminToken);

      const response = await fetch(
        `${API_BASE_URL}/history?limit=200`,
        {
          headers: {
            Authorization: `Bearer ${adminToken}`,
          },
        }
      );

      if (response.status === 401) {
        router.replace('/admin-login');
        return;
      }

      if (!response.ok) {
        throw new Error(
          'Could not load prediction history.'
        );
      }

      const data = await response.json();

      if (!Array.isArray(data)) {
        throw new Error(
          'Invalid prediction history response.'
        );
      }

      setRecords(data as HistoryRecord[]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load history.'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [router]);

  useFocusEffect(
    useCallback(() => {
      loadHistory();
    }, [loadHistory])
  );

  const filteredRecords = useMemo(() => {
    const query = search.trim().toLowerCase();

    return records
      .filter(record => {
        if (
          diseaseFilter !== 'all' &&
          record.class_key !== diseaseFilter
        ) {
          return false;
        }

        if (
          userFilter !== 'All' &&
          record.user_type !== userFilter
        ) {
          return false;
        }

        if (!query) return true;

        const dateText = formatDate(
          record.created_at
        ).toLowerCase();

        return (
          record.class_name.toLowerCase().includes(query) ||
          dateText.includes(query) ||
          record.created_at.toLowerCase().includes(query) ||
          record.user_type.toLowerCase().includes(query)
        );
      })
      .sort((a, b) => {
        const timeA = new Date(a.created_at).getTime();
        const timeB = new Date(b.created_at).getTime();

        if (sortOrder === 'newest') {
          return timeB - timeA;
        }

        return timeA - timeB;
      });
  }, [
    records,
    search,
    diseaseFilter,
    userFilter,
    sortOrder,
  ]);

  const cancelSelection = () => {
    setSelectMode(false);
    setSelectedIds([]);
  };

  const toggleSelected = (id: number) => {
    setSelectedIds(current =>
      current.includes(id)
        ? current.filter(item => item !== id)
        : [...current, id]
    );
  };

  const openRecord = (record: HistoryRecord) => {
    if (selectMode) {
      toggleSelected(record.id);
      return;
    }

    router.push({
      pathname: '/admin-results',
      params: {
        historyId: String(record.id),
      },
    });
  };

  const deleteSelected = () => {
    if (selectedIds.length === 0 || deleting) {
      return;
    }

    Alert.alert(
      'Delete Predictions',
      `Permanently delete ${selectedIds.length} selected prediction(s)? This cannot be undone.`,
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete Permanently',
          style: 'destructive',
          onPress: async () => {
            setDeleting(true);

            try {
              const adminToken = await getAdminToken();

              if (!adminToken) {
                router.replace('/admin-login');
                return;
              }

              const response = await fetch(
                `${API_BASE_URL}/history/delete`,
                {
                  method: 'POST',
                  headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${adminToken}`,
                  },
                  body: JSON.stringify({
                    ids: selectedIds,
                  }),
                }
              );

              if (!response.ok) {
                throw new Error(
                  'Unable to delete the selected predictions.'
                );
              }

              const deletedIds = new Set(selectedIds);

              setRecords(current =>
                current.filter(
                  item => !deletedIds.has(item.id)
                )
              );

              cancelSelection();

              Alert.alert(
                'Deleted',
                'The selected predictions were permanently deleted.'
              );
            } catch (err) {
              Alert.alert(
                'Deletion Failed',
                err instanceof Error
                  ? err.message
                  : 'Please try again.'
              );
            } finally {
              setDeleting(false);
            }
          },
        },
      ]
    );
  };

  const resetFilters = () => {
    setSearch('');
    setDiseaseFilter('all');
    setUserFilter('All');
    setSortOrder('newest');
  };

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadHistory(true)}
            tintColor={COLORS.text}
          />
        }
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
          Prediction History
        </Text>

        <Text style={styles.subtitle}>
          Review and manage previous scans
        </Text>

        {/* Search and filter */}
        <View style={styles.searchRow}>
          <View style={styles.searchBox}>
            <Image
              source={require('../../assets/images/search-interface-symbol.png')}
              style={styles.searchIcon}
              resizeMode="contain"
            />

            <TextInput
              style={styles.searchInput}
              placeholder="Search by date or disease"
              placeholderTextColor="#888888"
              value={search}
              onChangeText={setSearch}
              autoCorrect={false}
            />
          </View>

          <Pressable
            style={styles.filterButton}
            onPress={() =>
              setShowFilters(current => !current)
            }
          >
            <Image
              source={require('../../assets/images/filter.png')}
              style={styles.filterIcon}
              resizeMode="contain"
            />
          </Pressable>
        </View>

        {/* Functional filters */}
        {showFilters && (
          <View style={styles.filterPanel}>
            <Text style={styles.filterHeading}>
              Disease
            </Text>

            <View style={styles.chipRow}>
              {DISEASES.map(option => (
                <Pressable
                  key={option.key}
                  style={[
                    styles.chip,
                    diseaseFilter === option.key &&
                      styles.chipActive,
                  ]}
                  onPress={() =>
                    setDiseaseFilter(option.key)
                  }
                >
                  <Text
                    style={[
                      styles.chipText,
                      diseaseFilter === option.key &&
                        styles.chipTextActive,
                    ]}
                  >
                    {option.label}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Text style={styles.filterHeading}>
              Submitted By
            </Text>

            <View style={styles.chipRow}>
              {(['All', 'User', 'Admin'] as UserFilter[])
                .map(option => (
                  <Pressable
                    key={option}
                    style={[
                      styles.chip,
                      userFilter === option &&
                        styles.chipActive,
                    ]}
                    onPress={() => setUserFilter(option)}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        userFilter === option &&
                          styles.chipTextActive,
                      ]}
                    >
                      {option}
                    </Text>
                  </Pressable>
                ))}
            </View>

            <Text style={styles.filterHeading}>
              Sort By
            </Text>

            <View style={styles.chipRow}>
              <Pressable
                style={[
                  styles.chip,
                  sortOrder === 'newest' &&
                    styles.chipActive,
                ]}
                onPress={() => setSortOrder('newest')}
              >
                <Text
                  style={[
                    styles.chipText,
                    sortOrder === 'newest' &&
                      styles.chipTextActive,
                  ]}
                >
                  Newest First
                </Text>
              </Pressable>

              <Pressable
                style={[
                  styles.chip,
                  sortOrder === 'oldest' &&
                    styles.chipActive,
                ]}
                onPress={() => setSortOrder('oldest')}
              >
                <Text
                  style={[
                    styles.chipText,
                    sortOrder === 'oldest' &&
                      styles.chipTextActive,
                  ]}
                >
                  Oldest First
                </Text>
              </Pressable>
            </View>

            <Pressable onPress={resetFilters}>
              <Text style={styles.resetText}>
                Clear Filters
              </Text>
            </Pressable>
          </View>
        )}

        <View style={styles.separator} />

        {/* Delete mode */}
        {!selectMode ? (
          <View style={styles.deleteRow}>
            <Pressable
              style={styles.deleteIconButton}
              onPress={() => {
                setSelectMode(true);
                setSelectedIds([]);
              }}
            >
              <Image
                source={require('../../assets/images/delete.png')}
                style={styles.deleteIcon}
                resizeMode="contain"
              />
            </Pressable>
          </View>
        ) : (
          <View style={styles.selectionToolbar}>
            <Text style={styles.selectionCount}>
              {selectedIds.length} selected
            </Text>

            <Pressable
              style={styles.cancelButton}
              onPress={cancelSelection}
              disabled={deleting}
            >
              <Text style={styles.cancelText}>
                Cancel
              </Text>
            </Pressable>

            <Pressable
              style={[
                styles.deleteSelectedButton,
                selectedIds.length === 0 &&
                  styles.disabled,
              ]}
              onPress={deleteSelected}
              disabled={
                selectedIds.length === 0 || deleting
              }
            >
              <Text style={styles.deleteSelectedText}>
                {deleting ? 'Deleting...' : 'Delete Selected'}
              </Text>
            </Pressable>
          </View>
        )}

        {/* History records */}
        {loading ? (
          <View style={styles.loadingArea}>
            <ActivityIndicator
              size="large"
              color="#398248"
            />

            <Text style={styles.statusText}>
              Loading prediction history...
            </Text>
          </View>
        ) : error ? (
          <View style={styles.loadingArea}>
            <Text style={styles.statusText}>
              {error}
            </Text>

            <Pressable
              onPress={() => loadHistory()}
              style={styles.retryButton}
            >
              <Text style={styles.retryText}>
                Try Again
              </Text>
            </Pressable>
          </View>
        ) : filteredRecords.length === 0 ? (
          <View style={styles.loadingArea}>
            <Text style={styles.statusText}>
              {records.length === 0
                ? 'No predictions saved yet. New scans will appear here.'
                : 'No predictions match your search or filters.'}
            </Text>
          </View>
        ) : (
          <View style={styles.list}>
            {filteredRecords.map(record => (
              <Pressable
                key={record.id}
                style={({ pressed }) => [
                  styles.historyCard,
                  pressed && styles.pressed,
                ]}
                onPress={() => openRecord(record)}
              >
                {selectMode && (
                  <View style={styles.selectionCircle}>
                    <Ionicons
                      name={
                        selectedIds.includes(record.id)
                          ? 'checkmark-circle'
                          : 'ellipse-outline'
                      }
                      color={
                        selectedIds.includes(record.id)
                          ? '#256E34'
                          : '#91A892'
                      }
                      size={27}
                    />
                  </View>
                )}

                <Image
                  source={{
                    uri: `${API_BASE_URL}/history/${record.id}/image`,
                    headers: {
                      Authorization: `Bearer ${token}`,
                    },
                  }}
                  style={styles.thumbnail}
                  resizeMode="cover"
                />

                <View style={styles.recordContent}>
                  <Text
                    style={styles.diseaseName}
                    numberOfLines={1}
                  >
                    {record.class_name}
                  </Text>

                  <View style={styles.metaRow}>
                    <Image
                      source={require('../../assets/images/calendar.png')}
                      style={styles.calendarIcon}
                      resizeMode="contain"
                    />

                    <Text
                      style={styles.metaText}
                      numberOfLines={1}
                    >
                      {formatDate(record.created_at)}
                    </Text>
                  </View>

                  <View style={styles.metaRow}>
                    <Image
                      source={require('../../assets/images/target.png')}
                      style={styles.targetIcon}
                      resizeMode="contain"
                    />

                    <View style={styles.confidenceBox}>
                      <Text style={styles.confidenceText}>
                        Confidence: {Math.round(record.confidence)}%
                      </Text>
                    </View>
                  </View>

                  <View style={styles.metaRow}>
                    <Image
                      source={require('../../assets/images/user.png')}
                      style={styles.userIcon}
                      resizeMode="contain"
                    />

                    <Text style={styles.metaText}>
                      {record.user_type}
                    </Text>
                  </View>
                </View>

                {!selectMode && (
                  <Image
                    source={require('../../assets/images/next.png')}
                    style={styles.nextIcon}
                    resizeMode="contain"
                  />
                )}
              </Pressable>
            ))}
          </View>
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
    paddingBottom: 38,
  },

  backButton: {
    width: 82,
    height: 46,
    borderRadius: 25,
    backgroundColor: '#65A472',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'flex-start',
    marginBottom: 24,
  },

  backIcon: {
    width: 39,
    height: 39,
  },

  title: {
    color: COLORS.text,
    fontSize: 28,
    fontWeight: '600',
    marginBottom: 1,
  },

  subtitle: {
    color: COLORS.text,
    fontSize: 14,
    marginBottom: 12,
  },

  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },

  searchBox: {
    flex: 1,
    height: 36,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#C6D1C3',
    borderRadius: 9,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 9,
    gap: 8,
  },

  searchIcon: {
    width: 18,
    height: 18,
  },

  searchInput: {
    flex: 1,
    height: '100%',
    color: COLORS.text,
    fontSize: 14,
    paddingVertical: 0,
  },

  filterButton: {
    width: 49,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.iconBox,
    borderColor: COLORS.iconBorder,
    borderWidth: 1,
    borderRadius: 9,
  },

  filterIcon: {
    width: 28,
    height: 28,
  },

  filterPanel: {
    backgroundColor: '#FFFFFF',
    borderRadius: 13,
    padding: 14,
    marginTop: 10,
    borderWidth: 1,
    borderColor: '#D5E3CF',
  },

  filterHeading: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 8,
    marginTop: 8,
  },

  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },

  chip: {
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 16,
    backgroundColor: '#EDF3EA',
  },

  chipActive: {
    backgroundColor: '#256E34',
  },

  chipText: {
    color: COLORS.text,
    fontSize: 12,
  },

  chipTextActive: {
    color: '#FFFFFF',
  },

  resetText: {
    color: COLORS.text,
    fontSize: 13,
    textDecorationLine: 'underline',
    marginTop: 15,
  },

  separator: {
    height: 1,
    backgroundColor: '#D6E0CE',
    marginHorizontal: 4,
    marginTop: 14,
    marginBottom: 10,
  },

  deleteRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginBottom: 11,
  },

  deleteIconButton: {
    width: 49,
    height: 36,
    backgroundColor: COLORS.delete,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
  },

  deleteIcon: {
    width: 23,
    height: 23,
  },

  selectionToolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 12,
  },

  selectionCount: {
    flex: 1,
    fontSize: 12,
    color: COLORS.text,
  },

  cancelButton: {
    paddingHorizontal: 11,
    height: 35,
    borderRadius: 8,
    backgroundColor: '#D5E3CF',
    justifyContent: 'center',
  },

  cancelText: {
    color: COLORS.text,
    fontSize: 12,
  },

  deleteSelectedButton: {
    paddingHorizontal: 11,
    height: 35,
    borderRadius: 8,
    backgroundColor: COLORS.delete,
    justifyContent: 'center',
  },

  deleteSelectedText: {
    color: '#FFFFFF',
    fontSize: 12,
  },

  list: {
    gap: 11,
  },

  historyCard: {
    width: '100%',
    minHeight: 116,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 7,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.14,
    shadowRadius: 5,
    elevation: 3,
  },

  thumbnail: {
    width: 103,
    height: 99,
    borderRadius: 13,
    backgroundColor: '#E5F2E2',
  },

  recordContent: {
    flex: 1,
    paddingLeft: 8,
    paddingRight: 3,
    gap: 3,
  },

  diseaseName: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '500',
    marginBottom: 2,
  },

  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 18,
    gap: 4,
  },

  calendarIcon: {
    width: 22,
    height: 22,
  },

  targetIcon: {
    width: 17,
    height: 17,
    marginLeft: 2,
  },

  userIcon: {
    width: 18,
    height: 18,
    marginLeft: 1,
  },

  metaText: {
    color: COLORS.text,
    fontSize: 11,
    flexShrink: 1,
  },

  confidenceBox: {
    backgroundColor: COLORS.confidence,
    borderRadius: 7,
    paddingHorizontal: 5,
    paddingVertical: 3,
  },

  confidenceText: {
    color: COLORS.text,
    fontSize: 11,
  },

  nextIcon: {
    width: 34,
    height: 34,
    marginHorizontal: 4,
  },

  selectionCircle: {
    marginRight: 5,
  },

  loadingArea: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 35,
    gap: 12,
  },

  statusText: {
    color: COLORS.text,
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 21,
  },

  retryButton: {
    backgroundColor: '#408A4F',
    paddingHorizontal: 25,
    paddingVertical: 12,
    borderRadius: 10,
  },

  retryText: {
    color: '#FFFFFF',
  },

  disabled: {
    opacity: 0.45,
  },

  pressed: {
    opacity: 0.8,
  },
});
