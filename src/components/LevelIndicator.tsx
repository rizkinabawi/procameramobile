import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  interpolate,
} from 'react-native-reanimated';
import { COLORS } from '../utils/constants';
import { useCameraStore } from '../store/useCameraStore';

const LevelIndicator: React.FC = () => {
  const showLevel = useCameraStore((s) => s.showLevel);
  const [tilt, setTilt] = useState(0);
  const rotation = useSharedValue(0);

  useEffect(() => {
    // Simulate gyroscope with a gentle wobble
    let interval: ReturnType<typeof setInterval>;
    if (showLevel) {
      interval = setInterval(() => {
        const newTilt = (Math.random() - 0.5) * 6; // ±3 degrees
        setTilt(newTilt);
        rotation.value = withSpring(newTilt, { damping: 20, stiffness: 100 });
      }, 1500);
    }
    return () => clearInterval(interval);
  }, [showLevel]);

  const lineStyle = useAnimatedStyle(() => {
    const isLevel = Math.abs(rotation.value) < 1;
    return {
      transform: [{ rotate: `${rotation.value}deg` }],
      backgroundColor: isLevel ? COLORS.levelGreen : COLORS.textSecondary,
    };
  });

  const bubbleStyle = useAnimatedStyle(() => {
    return {
      transform: [{ translateX: interpolate(rotation.value, [-5, 5], [-20, 20]) }],
    };
  });

  if (!showLevel) return null;

  return (
    <View style={styles.container}>
      <View style={styles.trackContainer}>
        {/* Track marks */}
        <View style={[styles.mark, { left: '20%' }]} />
        <View style={[styles.mark, { left: '40%' }]} />
        <View style={[styles.centerMark, { left: '50%', marginLeft: -0.5 }]} />
        <View style={[styles.mark, { left: '60%' }]} />
        <View style={[styles.mark, { left: '80%' }]} />

        {/* Level line */}
        <Animated.View style={[styles.levelLine, lineStyle]} />

        {/* Bubble */}
        <Animated.View style={[styles.bubble, bubbleStyle]} />
      </View>
      <Text style={styles.label}>
        {Math.abs(tilt).toFixed(1)}°
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 12,
    left: '50%',
    marginLeft: -60,
    width: 120,
    alignItems: 'center',
    zIndex: 10,
  },
  trackContainer: {
    width: 100,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  levelLine: {
    width: 80,
    height: 2,
    borderRadius: 1,
  },
  mark: {
    position: 'absolute',
    width: 1,
    height: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
  },
  centerMark: {
    position: 'absolute',
    width: 1,
    height: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.5)',
  },
  bubble: {
    position: 'absolute',
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.accent,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  label: {
    color: COLORS.textSecondary,
    fontSize: 10,
    fontFamily: 'Courier',
    marginTop: 2,
  },
});

export default React.memo(LevelIndicator);
