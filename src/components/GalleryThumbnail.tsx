import React from 'react';
import { View, TouchableOpacity, StyleSheet, Image } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSequence,
  withTiming,
  withSpring,
} from 'react-native-reanimated';
import { COLORS, LAYOUT } from '../utils/constants';
import { useCameraStore } from '../store/useCameraStore';

interface GalleryThumbnailProps {
  onPress: () => void;
}

const GalleryThumbnail: React.FC<GalleryThumbnailProps> = ({ onPress }) => {
  const capturedImages = useCameraStore((s) => s.capturedImages);
  const scale = useSharedValue(1);
  const lastCount = React.useRef(0);

  React.useEffect(() => {
    if (capturedImages.length > lastCount.current) {
      scale.value = withSequence(
        withTiming(0.85, { duration: 80 }),
        withSpring(1, { damping: 12, stiffness: 200 })
      );
    }
    lastCount.current = capturedImages.length;
  }, [capturedImages.length]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const lastImage = capturedImages[0];

  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.7}>
      <Animated.View style={[styles.container, animStyle]}>
        {lastImage ? (
          <Image source={{ uri: lastImage.uri }} style={styles.image} />
        ) : (
          <View style={styles.placeholder}>
            <View style={styles.placeholderInner} />
          </View>
        )}
        {capturedImages.length > 1 && (
          <View style={styles.countBadge}>
            <Animated.Text style={styles.countText}>
              {capturedImages.length}
            </Animated.Text>
          </View>
        )}
      </Animated.View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    width: LAYOUT.THUMBNAIL_SIZE,
    height: LAYOUT.THUMBNAIL_SIZE,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.25)',
    overflow: 'hidden',
    backgroundColor: COLORS.bgTertiary,
  },
  image: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  placeholder: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.bgTertiary,
  },
  placeholderInner: {
    width: 18,
    height: 18,
    borderRadius: 3,
    borderWidth: 1.5,
    borderColor: COLORS.textTertiary,
  },
  countBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: COLORS.accent,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  countText: {
    color: COLORS.white,
    fontSize: 10,
    fontWeight: '700',
  },
});

export default React.memo(GalleryThumbnail);
