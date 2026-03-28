import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  interpolateColor,
  useDerivedValue,
} from 'react-native-reanimated';
import { Accelerometer } from 'expo-sensors';
import { COLORS } from '../utils/constants';
import { useCameraStore } from '../store/useCameraStore';

const TRACK_WIDTH = 120;
const BUBBLE_RANGE = 44; // px movement from center
const LEVEL_THRESHOLD = 1.5; // degrees considered "level"

const LevelIndicator: React.FC = () => {
  const showLevel = useCameraStore((s) => s.showLevel);

  // Shared values driven by real sensor
  const rollDeg = useSharedValue(0);   // left-right tilt (horizon level)
  const pitchDeg = useSharedValue(0);  // forward-back tilt

  useEffect(() => {
    if (!showLevel) return;

    Accelerometer.setUpdateInterval(100); // 10Hz
    const sub = Accelerometer.addListener(({ x, y, z }) => {
      // Roll: device tilted left/right (horizon)
      const roll = Math.atan2(x, Math.sqrt(y * y + z * z)) * (180 / Math.PI);
      // Pitch: device tilted forward/back
      const pitch = Math.atan2(y, Math.sqrt(x * x + z * z)) * (180 / Math.PI);

      rollDeg.value = withSpring(roll, { damping: 20, stiffness: 120 });
      pitchDeg.value = withSpring(pitch, { damping: 20, stiffness: 120 });
    });

    return () => sub.remove();
  }, [showLevel]);

  // Bubble X position = roll
  const bubbleXStyle = useAnimatedStyle(() => {
    const clampedRoll = Math.max(-LEVEL_THRESHOLD * 10, Math.min(LEVEL_THRESHOLD * 10, rollDeg.value));
    const x = (clampedRoll / (LEVEL_THRESHOLD * 10)) * BUBBLE_RANGE;
    const isLevel = Math.abs(rollDeg.value) < LEVEL_THRESHOLD;
    return {
      transform: [{ translateX: x }],
      backgroundColor: isLevel ? COLORS.levelGreen : COLORS.accent,
    };
  });

  // Horizon line rotation = roll angle
  const lineStyle = useAnimatedStyle(() => {
    const isLevel = Math.abs(rollDeg.value) < LEVEL_THRESHOLD;
    return {
      transform: [{ rotate: `${rollDeg.value}deg` }],
      backgroundColor: isLevel ? COLORS.levelGreen : 'rgba(255,255,255,0.4)',
    };
  });

  // Degree display
  const degreeStyle = useAnimatedStyle(() => ({
    opacity: 1,
  }));

  if (!showLevel) return null;

  return (
    <View style={styles.container}>
      {/* Pitch indicator (vertical strip on left) */}
      <View style={styles.pitchTrack}>
        <Animated.View style={[styles.pitchBubble, useAnimatedStyle(() => ({
          transform: [{ translateY: Math.max(-20, Math.min(20, pitchDeg.value)) * 0.8 }],
          backgroundColor: Math.abs(pitchDeg.value) < LEVEL_THRESHOLD ? COLORS.levelGreen : COLORS.accent,
        }))]} />
        <View style={styles.pitchCenter} />
      </View>

      {/* Main horizon level */}
      <View style={styles.trackContainer}>
        {/* Tick marks */}
        {[-40, -20, 0, 20, 40].map((pos, i) => (
          <View
            key={i}
            style={[styles.mark, { left: TRACK_WIDTH / 2 + pos, height: pos === 0 ? 12 : 7 }]}
          />
        ))}

        {/* Rotating horizon line */}
        <Animated.View style={[styles.levelLine, lineStyle]} />

        {/* Sliding bubble */}
        <Animated.View style={[styles.bubble, bubbleXStyle]} />
      </View>

      {/* Roll degree readout */}
      <Animated.Text style={[styles.degreeText, degreeStyle]}>
        {Math.abs(rollDeg.value) < LEVEL_THRESHOLD ? '━━' : `${rollDeg.value > 0 ? '+' : ''}${rollDeg.value.toFixed(1)}°`}
      </Animated.Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 60,
    alignSelf: 'center',
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
    zIndex: 10,
  },
  pitchTrack: {
    width: 4,
    height: 48,
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 2,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  pitchBubble: {
    width: 4,
    height: 8,
    borderRadius: 2,
    position: 'absolute',
  },
  pitchCenter: {
    width: 6,
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.4)',
    position: 'absolute',
  },
  trackContainer: {
    width: TRACK_WIDTH,
    height: 26,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  levelLine: {
    width: TRACK_WIDTH - 16,
    height: 1.5,
    borderRadius: 1,
  },
  mark: {
    position: 'absolute',
    width: 1,
    backgroundColor: 'rgba(255,255,255,0.25)',
    bottom: '30%',
  },
  bubble: {
    position: 'absolute',
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.5)',
  },
  degreeText: {
    color: COLORS.textSecondary,
    fontSize: 10,
    fontFamily: 'Courier',
    minWidth: 30,
    textAlign: 'left',
  },
});

export default React.memo(LevelIndicator);
