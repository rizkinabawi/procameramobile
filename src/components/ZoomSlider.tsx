import React, { useCallback } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  runOnJS,
} from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { COLORS, LAYOUT } from '../utils/constants';
import { useCameraStore } from '../store/useCameraStore';
import { clamp } from '../utils/helpers';

const SLIDER_WIDTH = LAYOUT.SCREEN_WIDTH - 120;
const ZOOM_MIN = 0;
const ZOOM_MAX = 1;
const ZOOM_LABELS = ['0.5×', '1×', '2×', '5×'];

const ZoomSlider: React.FC = () => {
  const zoom = useCameraStore((s) => s.zoom);
  const setZoom = useCameraStore((s) => s.setZoom);
  const mode = useCameraStore((s) => s.mode);

  const knobX = useSharedValue(zoom * SLIDER_WIDTH);
  const isActive = useSharedValue(false);

  const updateZoom = useCallback(
    (x: number) => {
      const normalized = clamp(x / SLIDER_WIDTH, 0, 1);
      setZoom(Math.round(normalized * 100) / 100);
    },
    [setZoom]
  );

  const panGesture = Gesture.Pan()
    .onBegin(() => {
      isActive.value = true;
    })
    .onUpdate((event) => {
      const newX = clamp(zoom * SLIDER_WIDTH + event.translationX, 0, SLIDER_WIDTH);
      knobX.value = newX;
      runOnJS(updateZoom)(newX);
    })
    .onEnd(() => {
      isActive.value = false;
      knobX.value = withTiming(zoom * SLIDER_WIDTH, { duration: 100 });
    });

  React.useEffect(() => {
    knobX.value = withTiming(zoom * SLIDER_WIDTH, { duration: 200 });
  }, [zoom]);

  const knobStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: knobX.value - 14 }],
  }));

  const fillStyle = useAnimatedStyle(() => ({
    width: knobX.value,
  }));

  const zoomDisplay = (0.5 + zoom * 4.5).toFixed(1);

  return (
    <View style={styles.container}>
      <Text style={styles.zoomLevel}>{zoomDisplay}×</Text>
      <View style={styles.track}>
        {/* Fill */}
        <Animated.View style={[styles.fill, fillStyle]} />

        {/* Labels */}
        {ZOOM_LABELS.map((label, i) => {
          const pos = (i / (ZOOM_LABELS.length - 1)) * SLIDER_WIDTH;
          return (
            <Text key={label} style={[styles.label, { left: pos - 12 }]}>
              {label}
            </Text>
          );
        })}

        {/* Knob */}
        <GestureDetector gesture={panGesture}>
          <Animated.View style={[styles.knob, knobStyle]}>
            <View style={styles.knobDot} />
          </Animated.View>
        </GestureDetector>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingHorizontal: 60,
    paddingVertical: 8,
  },
  zoomLevel: {
    color: COLORS.accent,
    fontSize: 14,
    fontWeight: '700',
    fontFamily: 'Courier',
    marginBottom: 6,
  },
  track: {
    width: SLIDER_WIDTH,
    height: 32,
    justifyContent: 'center',
    position: 'relative',
  },
  fill: {
    position: 'absolute',
    left: 0,
    height: 2,
    backgroundColor: COLORS.accent,
    borderRadius: 1,
    opacity: 0.5,
    top: 15,
  },
  knob: {
    position: 'absolute',
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(30, 30, 30, 0.9)',
    borderWidth: 2,
    borderColor: COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center',
    top: 2,
  },
  knobDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.accent,
  },
  label: {
    position: 'absolute',
    bottom: -2,
    color: COLORS.textTertiary,
    fontSize: 9,
    width: 24,
    textAlign: 'center',
  },
});

export default React.memo(ZoomSlider);
