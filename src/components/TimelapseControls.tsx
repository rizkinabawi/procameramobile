import React, { useEffect, useRef, useCallback } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSequence,
  withRepeat,
  Easing,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, TIMELAPSE_INTERVALS, LAYOUT } from '../utils/constants';
import { useCameraStore } from '../store/useCameraStore';
import { formatTime } from '../utils/helpers';

const TimelapseControls: React.FC = () => {
  const mode = useCameraStore((s) => s.mode);
  const timelapseInterval = useCameraStore((s) => s.timelapseInterval);
  const setTimelapseInterval = useCameraStore((s) => s.setTimelapseInterval);
  const isTimelapseActive = useCameraStore((s) => s.isTimelapseActive);
  const setIsTimelapseActive = useCameraStore((s) => s.setIsTimelapseActive);
  const timelapseProgress = useCameraStore((s) => s.timelapseProgress);
  const setTimelapseProgress = useCameraStore((s) => s.setTimelapseProgress);
  const timelapseCaptureCount = useCameraStore((s) => s.timelapseCaptureCount);
  const setTimelapseCaptureCount = useCameraStore((s) => s.setTimelapseCaptureCount);
  const addCapturedImage = useCameraStore((s) => s.addCapturedImage);

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const captureFlash = useSharedValue(0);
  const progressAnim = useSharedValue(0);
  const pulseOpacity = useSharedValue(1);

  useEffect(() => {
    if (isTimelapseActive) {
      pulseOpacity.value = withRepeat(
        withSequence(
          withTiming(0.3, { duration: 800, easing: Easing.inOut(Easing.ease) }),
          withTiming(1, { duration: 800, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        true
      );

      let elapsed = 0;
      let captures = 0;
      timerRef.current = setInterval(() => {
        elapsed++;
        setTimelapseProgress(elapsed);

        if (elapsed % timelapseInterval === 0) {
          captures++;
          setTimelapseCaptureCount(captures);

          // Flash effect
          captureFlash.value = withSequence(
            withTiming(1, { duration: 50 }),
            withTiming(0, { duration: 150 })
          );

          addCapturedImage({
            id: `tl_${Date.now()}`,
            uri: `https://picsum.photos/400/600?random=${Date.now()}_tl`,
            timestamp: Date.now(),
            mode: 'timelapse',
          });
        }
      }, 1000);
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      pulseOpacity.value = withTiming(1, { duration: 200 });
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isTimelapseActive, timelapseInterval]);

  const flashStyle = useAnimatedStyle(() => ({
    opacity: captureFlash.value * 0.3,
  }));

  const indicatorStyle = useAnimatedStyle(() => ({
    opacity: pulseOpacity.value,
  }));

  if (mode !== 'timelapse') return null;

  return (
    <View style={styles.container}>
      {/* Capture flash overlay */}
      <Animated.View style={[styles.flashOverlay, flashStyle]} pointerEvents="none" />

      {/* Interval selector */}
      <View style={styles.intervalSection}>
        <Text style={styles.sectionLabel}>INTERVAL</Text>
        <View style={styles.intervalButtons}>
          {TIMELAPSE_INTERVALS.map((interval) => (
            <TouchableOpacity
              key={interval}
              style={[
                styles.intervalBtn,
                timelapseInterval === interval && styles.intervalBtnActive,
              ]}
              onPress={() => setTimelapseInterval(interval)}
              disabled={isTimelapseActive}
            >
              <Text
                style={[
                  styles.intervalText,
                  timelapseInterval === interval && styles.intervalTextActive,
                ]}
              >
                {interval}s
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Status display */}
      {isTimelapseActive && (
        <View style={styles.statusSection}>
          <Animated.View style={[styles.recordDot, indicatorStyle]} />
          <View style={styles.statusInfo}>
            <Text style={styles.statusTime}>{formatTime(timelapseProgress)}</Text>
            <Text style={styles.statusCaptures}>
              {timelapseCaptureCount} frames
            </Text>
          </View>
        </View>
      )}

      {/* Progress bar */}
      {isTimelapseActive && (
        <View style={styles.progressBar}>
          <View
            style={[
              styles.progressFill,
              {
                width: `${((timelapseProgress % timelapseInterval) / timelapseInterval) * 100}%`,
              },
            ]}
          />
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 20,
    paddingVertical: 8,
  },
  flashOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: COLORS.accent,
    zIndex: 50,
  },
  sectionLabel: {
    color: COLORS.textSecondary,
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 2,
    marginBottom: 8,
    textAlign: 'center',
  },
  intervalSection: {
    alignItems: 'center',
  },
  intervalButtons: {
    flexDirection: 'row',
    gap: 10,
  },
  intervalBtn: {
    width: 48,
    height: 32,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  intervalBtnActive: {
    backgroundColor: COLORS.accentDim,
    borderColor: COLORS.accent,
  },
  intervalText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  intervalTextActive: {
    color: COLORS.accent,
  },
  statusSection: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
    gap: 8,
  },
  recordDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.red,
  },
  statusInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  statusTime: {
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: '600',
    fontFamily: 'Courier',
  },
  statusCaptures: {
    color: COLORS.textSecondary,
    fontSize: 12,
  },
  progressBar: {
    height: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 1.5,
    marginTop: 10,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: COLORS.accent,
    borderRadius: 1.5,
  },
});

export default React.memo(TimelapseControls);
