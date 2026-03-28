/**
 * ZoomWheel — Rotary dial zoom control, camera-style.
 * Drag left/right to zoom, looks like a physical camera lens ring.
 */
import React, { useCallback } from 'react';
import { View, Text, StyleSheet, Dimensions, TouchableOpacity } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  runOnJS,
} from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { COLORS } from '../utils/constants';
import { useCameraStore } from '../store/useCameraStore';
import { clamp } from '../utils/helpers';

const SCREEN_W = Dimensions.get('window').width;
const WHEEL_WIDTH = SCREEN_W * 0.7;
const TICK_COUNT = 42; // number of tick marks on the dial
const TICK_SPACING = WHEEL_WIDTH / TICK_COUNT;
const SENSITIVITY = 0.003; // zoom change per pixel dragged

// Quick zoom presets - tap to jump
const ZOOM_PRESETS = [
  { label: '0.5×', zoom: 0.0 },
  { label: '1×',   zoom: 0.06 },
  { label: '2×',   zoom: 0.17 },
  { label: '5×',   zoom: 0.44 },
  { label: '10×',  zoom: 1.0 },
];

const ZoomWheel: React.FC = () => {
  const zoom = useCameraStore((s) => s.zoom);
  const setZoom = useCameraStore((s) => s.setZoom);
  const mode = useCameraStore((s) => s.mode);

  // Track zoom in a shared value so Reanimated can read it on UI thread (avoids stale closure)
  const zoomSv = useSharedValue(zoom);
  React.useEffect(() => { zoomSv.value = zoom; }, [zoom]);

  // Offset of the dial (visual scroll)
  const offset = useSharedValue(zoom * WHEEL_WIDTH);
  const startOffset = useSharedValue(0);

  const updateZoom = useCallback((newZoom: number) => {
    setZoom(clamp(newZoom, 0, 1));
  }, [setZoom]);

  const panGesture = Gesture.Pan()
    .onBegin(() => {
      startOffset.value = offset.value;
    })
    .onUpdate((e) => {
      // Dragging right = zoom in
      const newOffset = clamp(startOffset.value + e.translationX, 0, WHEEL_WIDTH);
      offset.value = newOffset;
      runOnJS(updateZoom)(newOffset / WHEEL_WIDTH);
    })
    .onEnd(() => {
      // Snap to current zoom using shared value (not stale JS closure)
      offset.value = withSpring(zoomSv.value * WHEEL_WIDTH, { damping: 18, stiffness: 150 });
    });

  // Keep offset in sync when zoom changes from outside (e.g. preset tap)
  React.useEffect(() => {
    offset.value = withSpring(zoom * WHEEL_WIDTH, { damping: 16, stiffness: 180 });
  }, [zoom]);

  const dialStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: -(offset.value % (TICK_SPACING * 2)) }],
  }));

  const zoomDisplay = (0.5 + zoom * 9.5).toFixed(1);

  if (mode === 'timelapse') return null;

  return (
    <View style={styles.outerContainer}>
      {/* Quick preset taps */}
      <View style={styles.presets}>
        {ZOOM_PRESETS.map((p) => {
          const active = Math.abs(zoom - p.zoom) < 0.04;
          return (
            <TouchableOpacity
              key={p.label}
              onPress={() => setZoom(p.zoom)}
              activeOpacity={0.7}
            >
              <Text style={[styles.preset, active && styles.presetActive]}>
                {p.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Rotary dial */}
      <View style={styles.wheelContainer}>
        {/* Zoom level indicator */}
        <View style={styles.indicator}>
          <View style={styles.indicatorLine} />
          <Text style={styles.zoomLabel}>{zoomDisplay}×</Text>
          <View style={styles.indicatorLine} />
        </View>

        {/* Dial track with ticks */}
        <GestureDetector gesture={panGesture}>
          <View style={styles.dialTrack}>
            {/* Fade masks */}
            <View style={styles.leftMask} pointerEvents="none" />
            <View style={styles.rightMask} pointerEvents="none" />

            {/* Scrolling tick tape */}
            <Animated.View style={[styles.tickTape, dialStyle]}>
              {Array.from({ length: TICK_COUNT * 2 }).map((_, i) => {
                const isMajor = i % 7 === 0;
                return (
                  <View
                    key={i}
                    style={[
                      styles.tick,
                      isMajor && styles.tickMajor,
                      { left: i * TICK_SPACING },
                    ]}
                  />
                );
              })}
            </Animated.View>

            {/* Center cursor */}
            <View style={styles.cursor} pointerEvents="none" />
          </View>
        </GestureDetector>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  outerContainer: {
    alignItems: 'center',
    paddingVertical: 4,
  },
  presets: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    marginBottom: 4,
  },
  preset: {
    color: COLORS.textTertiary,
    fontSize: 11,
    fontWeight: '600',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    overflow: 'hidden',
  },
  presetActive: {
    color: COLORS.accent,
    backgroundColor: 'rgba(232,116,14,0.15)',
  },
  wheelContainer: {
    alignItems: 'center',
    width: WHEEL_WIDTH,
  },
  indicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 3,
  },
  indicatorLine: {
    flex: 1,
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  zoomLabel: {
    color: COLORS.accent,
    fontSize: 13,
    fontWeight: '700',
    fontFamily: 'Courier',
    minWidth: 40,
    textAlign: 'center',
  },
  dialTrack: {
    width: WHEEL_WIDTH,
    height: 32,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: 6,
    borderWidth: 0.5,
    borderColor: 'rgba(255,255,255,0.1)',
    overflow: 'hidden',
    justifyContent: 'flex-end',
    position: 'relative',
  },
  tickTape: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 32,
    flexDirection: 'row',
  },
  tick: {
    position: 'absolute',
    bottom: 4,
    width: 1,
    height: 10,
    backgroundColor: 'rgba(255,255,255,0.25)',
    borderRadius: 0.5,
  },
  tickMajor: {
    height: 18,
    backgroundColor: 'rgba(255,255,255,0.5)',
    width: 1.5,
  },
  cursor: {
    position: 'absolute',
    alignSelf: 'center',
    width: 2,
    height: 28,
    backgroundColor: COLORS.accent,
    borderRadius: 1,
    top: 2,
    zIndex: 5,
  },
  leftMask: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 44,
    zIndex: 3,
    // Gradient-like fade using opacity overlay
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderTopLeftRadius: 6,
    borderBottomLeftRadius: 6,
  },
  rightMask: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: 44,
    zIndex: 3,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderTopRightRadius: 6,
    borderBottomRightRadius: 6,
  },
});

export default React.memo(ZoomWheel);
