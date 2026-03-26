import React, { useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Image,
  TouchableOpacity,
  Dimensions,
  Platform,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  FadeIn,
  FadeOut,
  SlideInRight,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../utils/constants';
import { useCameraStore, CapturedImage } from '../store/useCameraStore';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const GRID_GAP = 2;
const NUM_COLUMNS = 3;
const ITEM_SIZE = (SCREEN_WIDTH - GRID_GAP * (NUM_COLUMNS + 1)) / NUM_COLUMNS;

interface GalleryScreenProps {
  onClose: () => void;
}

const GalleryScreen: React.FC<GalleryScreenProps> = ({ onClose }) => {
  const capturedImages = useCameraStore((s) => s.capturedImages);
  const clearGallery = useCameraStore((s) => s.clearGallery);

  const renderItem = useCallback(
    ({ item, index }: { item: CapturedImage; index: number }) => (
      <Animated.View
        entering={FadeIn.delay(index * 50).duration(300)}
        style={styles.itemContainer}
      >
        <Image source={{ uri: item.uri }} style={styles.image} />
        <View style={styles.imageOverlay}>
          <Text style={styles.imageMode}>{item.mode.toUpperCase()}</Text>
        </View>
      </Animated.View>
    ),
    []
  );

  const keyExtractor = useCallback((item: CapturedImage) => item.id, []);

  return (
    <Animated.View
      entering={SlideInRight.duration(300)}
      style={styles.container}
    >
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={onClose}>
          <Ionicons name="chevron-back" size={24} color={COLORS.white} />
        </TouchableOpacity>
        <Text style={styles.title}>GALLERY</Text>
        <TouchableOpacity
          style={styles.clearBtn}
          onPress={clearGallery}
          disabled={capturedImages.length === 0}
        >
          <Text
            style={[
              styles.clearText,
              capturedImages.length === 0 && { opacity: 0.3 },
            ]}
          >
            Clear All
          </Text>
        </TouchableOpacity>
      </View>

      {/* Image count */}
      <View style={styles.countBar}>
        <Text style={styles.countText}>
          {capturedImages.length} {capturedImages.length === 1 ? 'photo' : 'photos'}
        </Text>
      </View>

      {/* Grid */}
      {capturedImages.length > 0 ? (
        <FlatList
          data={capturedImages}
          renderItem={renderItem}
          keyExtractor={keyExtractor}
          numColumns={NUM_COLUMNS}
          contentContainerStyle={styles.grid}
          showsVerticalScrollIndicator={false}
          columnWrapperStyle={styles.row}
        />
      ) : (
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIcon}>
            <Ionicons name="images-outline" size={48} color={COLORS.textTertiary} />
          </View>
          <Text style={styles.emptyTitle}>No photos yet</Text>
          <Text style={styles.emptySubtitle}>
            Start capturing to see your photos here
          </Text>
        </View>
      )}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: COLORS.bg,
    zIndex: 100,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Platform.OS === 'ios' ? 56 : 40,
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 0.5,
    borderBottomColor: 'rgba(255, 255, 255, 0.06)',
  },
  backBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 2,
  },
  clearBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  clearText: {
    color: COLORS.red,
    fontSize: 13,
    fontWeight: '600',
  },
  countBar: {
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  countText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '500',
  },
  grid: {
    paddingHorizontal: GRID_GAP,
    paddingBottom: 40,
  },
  row: {
    gap: GRID_GAP,
    marginBottom: GRID_GAP,
  },
  itemContainer: {
    width: ITEM_SIZE,
    height: ITEM_SIZE,
    borderRadius: 4,
    overflow: 'hidden',
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  imageOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingVertical: 3,
    paddingHorizontal: 6,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  imageMode: {
    color: COLORS.textSecondary,
    fontSize: 8,
    fontWeight: '600',
    letterSpacing: 1,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 80,
  },
  emptyIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    color: COLORS.textPrimary,
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 6,
  },
  emptySubtitle: {
    color: COLORS.textTertiary,
    fontSize: 13,
  },
});

export default React.memo(GalleryScreen);
