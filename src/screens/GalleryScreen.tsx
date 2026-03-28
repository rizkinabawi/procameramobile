/**
 * GalleryScreen
 * - Grid view: 3-column thumbnails, tap to open
 * - Fullscreen viewer: horizontal swipe with snapping (FlatList pagingEnabled)
 * - Simple, minimal UI
 */
import React, { useCallback, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, Image,
  TouchableOpacity, Dimensions, Platform, StatusBar,
} from 'react-native';
import Animated, {
  useSharedValue, useAnimatedStyle, withTiming,
  FadeIn, FadeOut, SlideInRight, SlideOutRight,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS } from '../utils/constants';
import { useCameraStore, CapturedImage } from '../store/useCameraStore';

const { width: SW, height: SH } = Dimensions.get('window');
const GRID_GAP = 2;
const NUM_COLS = 3;
const THUMB_SIZE = (SW - GRID_GAP * (NUM_COLS + 1)) / NUM_COLS;

interface GalleryScreenProps { onClose: () => void; }

// ── Full screen viewer ────────────────────────────────────────
const FullScreenViewer: React.FC<{
  images: CapturedImage[];
  initialIndex: number;
  onClose: () => void;
}> = ({ images, initialIndex, onClose }) => {
  const insets = useSafeAreaInsets();
  const listRef = useRef<FlatList>(null);
  const [currentIndex, setCurrentIndex] = useState(initialIndex);

  // Scroll to initial position after mount
  const onLayout = useCallback(() => {
    listRef.current?.scrollToIndex({ index: initialIndex, animated: false });
  }, [initialIndex]);

  const onViewableChanged = useCallback(({ viewableItems }: any) => {
    if (viewableItems.length > 0) {
      setCurrentIndex(viewableItems[0].index ?? 0);
    }
  }, []);

  const viewConfigRef = useRef({ viewAreaCoveragePercentThreshold: 50 });

  const renderItem = useCallback(({ item }: { item: CapturedImage }) => (
    <View style={{ width: SW, height: SH, alignItems: 'center', justifyContent: 'center', backgroundColor: '#000' }}>
      <Image
        source={{ uri: item.uri }}
        style={{ width: SW, height: SH }}
        resizeMode="contain"
      />
    </View>
  ), []);

  const current = images[currentIndex];

  return (
    <Animated.View entering={FadeIn.duration(200)} exiting={FadeOut.duration(200)} style={StyleSheet.absoluteFill}>
      <View style={{ flex: 1, backgroundColor: '#000' }}>
        {/* Close & info bar */}
        <View style={[fv.header, { paddingTop: insets.top + 6 }]}>
          <TouchableOpacity onPress={onClose} style={fv.closeBtn}>
            <Ionicons name="close" size={24} color="#fff" />
          </TouchableOpacity>
          <Text style={fv.counter}>{currentIndex + 1} / {images.length}</Text>
          <View style={{ width: 40 }} />
        </View>

        {/* Swipeable image list */}
        <FlatList
          ref={listRef}
          data={images}
          renderItem={renderItem}
          keyExtractor={(img) => img.id}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onViewableItemsChanged={onViewableChanged}
          viewabilityConfig={viewConfigRef.current}
          onLayout={onLayout}
          getItemLayout={(_, index) => ({ length: SW, offset: SW * index, index })}
          initialScrollIndex={initialIndex}
          removeClippedSubviews
          maxToRenderPerBatch={3}
          windowSize={5}
        />

        {/* Bottom info bar */}
        {current && (
          <View style={[fv.infoBar, { paddingBottom: insets.bottom + 8 }]}>
            <View style={fv.modeBadge}>
              <Text style={fv.modeText}>{current.mode.toUpperCase()}</Text>
            </View>
            <Text style={fv.dateText}>
              {new Date(current.timestamp).toLocaleDateString('en-US', {
                month: 'short', day: 'numeric', year: 'numeric',
                hour: '2-digit', minute: '2-digit',
              })}
            </Text>
          </View>
        )}
      </View>
    </Animated.View>
  );
};

const fv = StyleSheet.create({
  header: {
    position: 'absolute', top: 0, left: 0, right: 0, zIndex: 10,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 12, paddingBottom: 8,
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
  closeBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  counter: { color: 'rgba(255,255,255,0.9)', fontSize: 13, fontWeight: '600' },
  infoBar: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: 'rgba(0,0,0,0.6)', paddingHorizontal: 16, paddingTop: 10,
    flexDirection: 'row', alignItems: 'center', gap: 10,
  },
  modeBadge: {
    backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 4,
    paddingHorizontal: 7, paddingVertical: 2,
  },
  modeText: { color: 'rgba(255,255,255,0.7)', fontSize: 10, fontWeight: '700', letterSpacing: 1 },
  dateText: { color: 'rgba(255,255,255,0.5)', fontSize: 11 },
});

// ── Grid thumbnail ────────────────────────────────────────────
const GridItem: React.FC<{
  item: CapturedImage;
  index: number;
  onPress: (index: number) => void;
}> = React.memo(({ item, index, onPress }) => (
  <Animated.View entering={FadeIn.delay(Math.min(index, 20) * 40).duration(250)} style={g.itemContainer}>
    <TouchableOpacity activeOpacity={0.85} onPress={() => onPress(index)} style={{ flex: 1 }}>
      <Image source={{ uri: item.uri }} style={g.thumb} />
      <View style={g.overlay}>
        <Text style={g.modeLabel}>{item.mode.charAt(0).toUpperCase()}</Text>
      </View>
    </TouchableOpacity>
  </Animated.View>
));

const g = StyleSheet.create({
  itemContainer: { width: THUMB_SIZE, height: THUMB_SIZE, borderRadius: 3, overflow: 'hidden', margin: GRID_GAP / 2 },
  thumb: { width: '100%', height: '100%', resizeMode: 'cover' },
  overlay: { position: 'absolute', bottom: 3, left: 3, backgroundColor: 'rgba(0,0,0,0.45)', borderRadius: 3, paddingHorizontal: 4, paddingVertical: 1 },
  modeLabel: { color: 'rgba(255,255,255,0.7)', fontSize: 8, fontWeight: '700' },
});

// ── Main GalleryScreen ────────────────────────────────────────
const GalleryScreen: React.FC<GalleryScreenProps> = ({ onClose }) => {
  const insets = useSafeAreaInsets();
  const capturedImages = useCameraStore((s) => s.capturedImages);
  const clearGallery   = useCameraStore((s) => s.clearGallery);
  const [viewingIndex, setViewingIndex] = useState<number | null>(null);

  const renderItem = useCallback(({ item, index }: { item: CapturedImage; index: number }) => (
    <GridItem item={item} index={index} onPress={setViewingIndex} />
  ), []);

  const keyExtractor = useCallback((item: CapturedImage) => item.id, []);

  const reversed = [...capturedImages].reverse(); // newest first

  return (
    <Animated.View
      entering={SlideInRight.duration(280)}
      exiting={SlideOutRight.duration(280)}
      style={styles.container}
    >
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity style={styles.backBtn} onPress={onClose}>
          <Ionicons name="arrow-back" size={22} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.title}>GALLERY</Text>
        <TouchableOpacity
          style={styles.clearBtn}
          onPress={clearGallery}
          disabled={capturedImages.length === 0}
        >
          <Text style={[styles.clearText, capturedImages.length === 0 && { opacity: 0.3 }]}>
            Clear
          </Text>
        </TouchableOpacity>
      </View>

      {/* Count */}
      <Text style={styles.countText}>
        {capturedImages.length} {capturedImages.length === 1 ? 'photo' : 'photos'}
      </Text>

      {/* Grid */}
      {capturedImages.length > 0 ? (
        <FlatList
          data={reversed}
          renderItem={renderItem}
          keyExtractor={keyExtractor}
          numColumns={NUM_COLS}
          contentContainerStyle={styles.grid}
          showsVerticalScrollIndicator={false}
          removeClippedSubviews
          maxToRenderPerBatch={12}
          windowSize={7}
        />
      ) : (
        <View style={styles.emptyContainer}>
          <Ionicons name="images-outline" size={52} color={COLORS.textTertiary} />
          <Text style={styles.emptyTitle}>No photos yet</Text>
          <Text style={styles.emptySubtitle}>Capture to see them here</Text>
        </View>
      )}

      {/* Fullscreen viewer overlay */}
      {viewingIndex !== null && (
        <FullScreenViewer
          images={reversed}
          initialIndex={viewingIndex}
          onClose={() => setViewingIndex(null)}
        />
      )}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: { ...StyleSheet.absoluteFillObject, backgroundColor: '#0A0A0A', zIndex: 100 },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 14, paddingBottom: 10,
    borderBottomWidth: 0.5, borderBottomColor: 'rgba(255,255,255,0.06)',
  },
  backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  title: { color: '#fff', fontSize: 13, fontWeight: '700', letterSpacing: 2 },
  clearBtn: { paddingHorizontal: 10, paddingVertical: 6 },
  clearText: { color: COLORS.red, fontSize: 13, fontWeight: '600' },
  countText: { color: COLORS.textTertiary, fontSize: 11, paddingHorizontal: 14, paddingVertical: 8 },
  grid: { paddingHorizontal: GRID_GAP / 2, paddingBottom: 40 },
  emptyContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 },
  emptyTitle: { color: '#fff', fontSize: 17, fontWeight: '600' },
  emptySubtitle: { color: COLORS.textTertiary, fontSize: 13 },
});

export default React.memo(GalleryScreen);
