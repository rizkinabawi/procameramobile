/**
 * ShutterButton
 *
 * Tap  (burst OFF) → 1 photo
 * Tap  (burst ON)  → 5 rapid photos at 200ms intervals
 * Hold (any mode)  → continuous burst up to MAX_BURST=24, stops on release
 *
 * Video: tap toggles recording
 * Timelapse: tap toggles timelapse
 */
import React, { useCallback, useRef } from 'react';
import { View, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue, useAnimatedStyle, withSpring, withSequence,
  withTiming, runOnJS,
} from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { COLORS, LAYOUT, ANIMATION } from '../utils/constants';
import { useCameraStore } from '../store/useCameraStore';
import { generateId } from '../utils/helpers';

// ── Config ────────────────────────────────────────────────────
const BURST_DEFAULT_COUNT = 5;   // Tap burst → 5 shots
const BURST_MAX_COUNT     = 24;  // Hold burst → up to 24 shots
const BURST_INTERVAL_MS   = 200; // ms between burst shots
const HOLD_START_MS       = 350; // ms to qualify as a "hold"

// ─────────────────────────────────────────────────────────────
interface ShutterButtonProps { onCapture?: () => void; }

const ShutterButton: React.FC<ShutterButtonProps> = ({ onCapture }) => {
  const mode              = useCameraStore((s) => s.mode);
  const isRecording       = useCameraStore((s) => s.isRecording);
  const setIsRecording    = useCameraStore((s) => s.setIsRecording);
  const isBurstMode       = useCameraStore((s) => s.isBurstMode);
  const burstCount        = useCameraStore((s) => s.burstCount);
  const setBurstCount     = useCameraStore((s) => s.setBurstCount);
  const addCapturedImage  = useCameraStore((s) => s.addCapturedImage);
  const isTimelapseActive = useCameraStore((s) => s.isTimelapseActive);
  const setIsTimelapseActive = useCameraStore((s) => s.setIsTimelapseActive);
  const startRecordingCallback = useCameraStore((s) => s.startRecordingCallback);
  const stopRecordingCallback  = useCameraStore((s) => s.stopRecordingCallback);

  const scale       = useSharedValue(1);
  const innerScale  = useSharedValue(1);
  const flashOpacity = useSharedValue(0);

  const isVideoMode = mode === 'video';
  const isTimelapse = mode === 'timelapse';

  // Refs for burst management (not React state to avoid re-renders)
  const burstIntervalRef  = useRef<ReturnType<typeof setInterval> | null>(null);
  const pressStartRef     = useRef<number>(0);
  const burstCountRef     = useRef(0);
  const isBurstingRef     = useRef(false);   // guard against duplicate starts
  const releasedRef       = useRef(false);   // flag for hold releasing

  // ── Core: single photo capture ───────────────────────────────
  const takeSinglePhoto = useCallback(async () => {
    const cb = useCameraStore.getState().captureCallback;
    const uri = cb ? await cb() : null;
    addCapturedImage({
      id: generateId(),
      uri: uri ?? `https://picsum.photos/seed/${Date.now()}/800/1066`,
      timestamp: Date.now(),
      mode: useCameraStore.getState().mode,
    });
    // Screen flash
    flashOpacity.value = withSequence(
      withTiming(0.5, { duration: 40 }),
      withTiming(0, { duration: 180 })
    );
    onCapture?.();
  }, [addCapturedImage, onCapture]);

  // ── Stop burst cleanly ────────────────────────────────────────
  const stopBurst = useCallback(() => {
    if (burstIntervalRef.current) {
      clearInterval(burstIntervalRef.current);
      burstIntervalRef.current = null;
    }
    isBurstingRef.current = false;
    // Clear counter after short delay (shows final count)
    setTimeout(() => setBurstCount(0), 1200);
    scale.value = withSpring(1, ANIMATION.SPRING_CONFIG);
    innerScale.value = withSpring(1, ANIMATION.SPRING_CONFIG);
  }, [setBurstCount]);

  // ── Start continuous burst (hold) ─────────────────────────────
  const startHoldBurst = useCallback(() => {
    if (isBurstingRef.current) return;
    isBurstingRef.current = true;
    burstCountRef.current = 0;
    releasedRef.current = false;
    setBurstCount(0);

    burstIntervalRef.current = setInterval(async () => {
      if (releasedRef.current || burstCountRef.current >= BURST_MAX_COUNT) {
        stopBurst();
        return;
      }
      burstCountRef.current += 1;
      setBurstCount(burstCountRef.current);
      await takeSinglePhoto();
    }, BURST_INTERVAL_MS);
  }, [takeSinglePhoto, stopBurst, setBurstCount]);

  // ── Tap burst: fixed 5 shots ──────────────────────────────────
  const startTapBurst = useCallback(async () => {
    isBurstingRef.current = true;
    burstCountRef.current = 0;
    setBurstCount(0);
    for (let i = 0; i < BURST_DEFAULT_COUNT; i++) {
      if (!isBurstingRef.current) break;
      burstCountRef.current = i + 1;
      setBurstCount(burstCountRef.current);
      await takeSinglePhoto();
      if (i < BURST_DEFAULT_COUNT - 1) {
        await new Promise(r => setTimeout(r, BURST_INTERVAL_MS));
      }
    }
    isBurstingRef.current = false;
    setTimeout(() => setBurstCount(0), 1200);
  }, [takeSinglePhoto, setBurstCount]);

  // ── Tap handler ───────────────────────────────────────────────
  const handleTap = useCallback(() => {
    if (isVideoMode) {
      if (isRecording) stopRecordingCallback?.();
      else startRecordingCallback?.();
    } else if (isTimelapse) {
      setIsTimelapseActive(!isTimelapseActive);
    } else if (isBurstMode) {
      startTapBurst();
    } else {
      takeSinglePhoto();
    }
  }, [isVideoMode, isRecording, isTimelapse, isTimelapseActive, isBurstMode,
      takeSinglePhoto, startTapBurst, startRecordingCallback, stopRecordingCallback, setIsTimelapseActive]);

  // ── Hold start ────────────────────────────────────────────────
  const handleHoldStart = useCallback(() => {
    if (!isVideoMode && !isTimelapse) {
      scale.value = withSpring(0.9, { damping: 20, stiffness: 200 });
      innerScale.value = withSpring(0.82, { damping: 20, stiffness: 200 });
      startHoldBurst();
    }
  }, [isVideoMode, isTimelapse, startHoldBurst]);

  // ── Hold end ──────────────────────────────────────────────────
  const handleHoldEnd = useCallback(() => {
    releasedRef.current = true;
    stopBurst();
  }, [stopBurst]);

  // ── Gestures: Race(LongPress, Tap) ───────────────────────────
  const tapGesture = Gesture.Tap()
    .onBegin(() => {
      pressStartRef.current = Date.now();
      scale.value = withSpring(0.92, ANIMATION.SPRING_SNAPPY);
      innerScale.value = withSpring(0.88, ANIMATION.SPRING_SNAPPY);
    })
    .onEnd(() => {
      scale.value = withSpring(1, ANIMATION.SPRING_CONFIG);
      innerScale.value = withSpring(1, ANIMATION.SPRING_CONFIG);
      runOnJS(handleTap)();
    })
    .onFinalize(() => {
      scale.value = withSpring(1, ANIMATION.SPRING_CONFIG);
      innerScale.value = withSpring(1, ANIMATION.SPRING_CONFIG);
    });

  const longPressGesture = Gesture.LongPress()
    .minDuration(HOLD_START_MS)
    .onStart(() => { runOnJS(handleHoldStart)(); })
    .onEnd(()   => { runOnJS(handleHoldEnd)(); })
    .onFinalize(() => { runOnJS(handleHoldEnd)(); });

  const composedGestures = Gesture.Race(longPressGesture, tapGesture);

  // ── Animated styles ───────────────────────────────────────────
  const outerRingStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const innerButtonStyle = useAnimatedStyle(() => {
    const isRec = isVideoMode && isRecording;
    return {
      transform: [{ scale: innerScale.value }],
      borderRadius: isRec ? 8 : LAYOUT.SHUTTER_SIZE / 2,
      width:  isRec ? 28 : LAYOUT.SHUTTER_SIZE - 12,
      height: isRec ? 28 : LAYOUT.SHUTTER_SIZE - 12,
      backgroundColor: isVideoMode || isTimelapse ? COLORS.red : COLORS.white,
    };
  });

  const flashOverlayStyle = useAnimatedStyle(() => ({
    opacity: flashOpacity.value,
  }));

  const isActive = (isVideoMode && isRecording) || (isTimelapse && isTimelapseActive);

  return (
    <View style={styles.wrapper}>
      {/* Screen flash */}
      <Animated.View style={[styles.flashOverlay, flashOverlayStyle]} pointerEvents="none" />

      {/* Burst counter badge */}
      {burstCount > 0 && (
        <View style={styles.burstBadge}>
          <Animated.Text style={styles.burstText}>{burstCount}</Animated.Text>
        </View>
      )}

      <GestureDetector gesture={composedGestures}>
        <Animated.View style={[styles.outerRing, outerRingStyle, isActive && styles.outerRingActive]}>
          <Animated.View style={[styles.innerButton, innerButtonStyle]} />
        </Animated.View>
      </GestureDetector>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: { alignItems: 'center', justifyContent: 'center' },
  outerRing: {
    width: LAYOUT.SHUTTER_RING_SIZE,
    height: LAYOUT.SHUTTER_RING_SIZE,
    borderRadius: LAYOUT.SHUTTER_RING_SIZE / 2,
    borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.8)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  outerRingActive: { borderColor: COLORS.red },
  innerButton: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  flashOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: COLORS.white,
    zIndex: 100,
    position: 'absolute',
    top: -500, left: -500, right: -500, bottom: -500,
  },
  burstBadge: {
    position: 'absolute',
    top: -22,
    backgroundColor: 'rgba(255,107,107,0.9)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    zIndex: 10,
  },
  burstText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '800',
    fontFamily: 'Courier',
    letterSpacing: 0.5,
  },
});

export default React.memo(ShutterButton);
