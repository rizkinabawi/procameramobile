import React, { useCallback, useRef } from 'react';
import { View, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withSequence,
  withTiming,
  runOnJS,
  interpolateColor,
} from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { COLORS, LAYOUT, ANIMATION } from '../utils/constants';
import { useCameraStore } from '../store/useCameraStore';
import { generateId } from '../utils/helpers';

interface ShutterButtonProps {
  onCapture?: () => void;
}

const ShutterButton: React.FC<ShutterButtonProps> = ({ onCapture }) => {
  const mode = useCameraStore((s) => s.mode);
  const isRecording = useCameraStore((s) => s.isRecording);
  const setIsRecording = useCameraStore((s) => s.setIsRecording);
  const isBurstMode = useCameraStore((s) => s.isBurstMode);
  const setIsBurstMode = useCameraStore((s) => s.setIsBurstMode);
  const burstCount = useCameraStore((s) => s.burstCount);
  const setBurstCount = useCameraStore((s) => s.setBurstCount);
  const addCapturedImage = useCameraStore((s) => s.addCapturedImage);
  const isTimelapseActive = useCameraStore((s) => s.isTimelapseActive);
  const setIsTimelapseActive = useCameraStore((s) => s.setIsTimelapseActive);

  const scale = useSharedValue(1);
  const innerScale = useSharedValue(1);
  const ringProgress = useSharedValue(0);
  const flashOpacity = useSharedValue(0);
  const isVideoMode = mode === 'video';
  const isTimelapse = mode === 'timelapse';

  const burstTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const capturePhoto = useCallback(() => {
    const newImage = {
      id: generateId(),
      uri: `https://picsum.photos/400/600?random=${Date.now()}`,
      timestamp: Date.now(),
      mode: useCameraStore.getState().mode,
    };
    addCapturedImage(newImage);

    // Flash effect
    flashOpacity.value = withSequence(
      withTiming(0.6, { duration: 50 }),
      withTiming(0, { duration: 200 })
    );

    onCapture?.();
  }, [addCapturedImage, onCapture]);

  const startBurstCapture = useCallback(() => {
    setIsBurstMode(true);
    setBurstCount(0);
    let count = 0;
    burstTimerRef.current = setInterval(() => {
      count++;
      setBurstCount(count);
      const newImage = {
        id: generateId(),
        uri: `https://picsum.photos/400/600?random=${Date.now()}_${count}`,
        timestamp: Date.now(),
        mode: useCameraStore.getState().mode,
      };
      addCapturedImage(newImage);
    }, 200);
  }, []);

  const stopBurstCapture = useCallback(() => {
    if (burstTimerRef.current) {
      clearInterval(burstTimerRef.current);
      burstTimerRef.current = null;
    }
    setIsBurstMode(false);
  }, []);

  const handleTap = useCallback(() => {
    if (isVideoMode) {
      if (isRecording) {
        setIsRecording(false);
      } else {
        setIsRecording(true);
      }
    } else if (isTimelapse) {
      setIsTimelapseActive(!isTimelapseActive);
    } else {
      capturePhoto();
    }
  }, [isVideoMode, isRecording, isTimelapse, isTimelapseActive, capturePhoto]);

  const tapGesture = Gesture.Tap()
    .onBegin(() => {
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
    .minDuration(300)
    .onStart(() => {
      if (!isVideoMode && !isTimelapse) {
        scale.value = withSpring(0.9, { damping: 20, stiffness: 200 });
        innerScale.value = withSpring(0.82, { damping: 20, stiffness: 200 });
        runOnJS(startBurstCapture)();
      }
    })
    .onEnd(() => {
      scale.value = withSpring(1, ANIMATION.SPRING_CONFIG);
      innerScale.value = withSpring(1, ANIMATION.SPRING_CONFIG);
      runOnJS(stopBurstCapture)();
    });

  const composedGestures = Gesture.Race(longPressGesture, tapGesture);

  const outerRingStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const innerButtonStyle = useAnimatedStyle(() => {
    const isRec = isVideoMode && isRecording;
    return {
      transform: [{ scale: innerScale.value }],
      borderRadius: isRec ? 8 : LAYOUT.SHUTTER_SIZE / 2,
      width: isRec ? 28 : LAYOUT.SHUTTER_SIZE - 12,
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
      {/* Flash overlay */}
      <Animated.View style={[styles.flashOverlay, flashOverlayStyle]} pointerEvents="none" />

      <GestureDetector gesture={composedGestures}>
        <Animated.View style={[styles.outerRing, outerRingStyle, isActive && styles.outerRingActive]}>
          <Animated.View style={[styles.innerButton, innerButtonStyle]} />
        </Animated.View>
      </GestureDetector>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  outerRing: {
    width: LAYOUT.SHUTTER_RING_SIZE,
    height: LAYOUT.SHUTTER_RING_SIZE,
    borderRadius: LAYOUT.SHUTTER_RING_SIZE / 2,
    borderWidth: 3,
    borderColor: 'rgba(255, 255, 255, 0.8)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  outerRingActive: {
    borderColor: COLORS.red,
    borderWidth: 3,
  },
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
    top: -500,
    left: -500,
    right: -500,
    bottom: -500,
  },
});

export default React.memo(ShutterButton);
