import React, { useRef, useEffect, useCallback } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { COLORS, CAMERA_MODES, ANIMATION, LAYOUT } from '../utils/constants';
import { useCameraStore, CameraMode } from '../store/useCameraStore';

const MODE_ITEM_WIDTH = 80;

const ModeSelector: React.FC = () => {
  const mode = useCameraStore((s) => s.mode);
  const setMode = useCameraStore((s) => s.setMode);
  const setShowProPanel = useCameraStore((s) => s.setShowProPanel);
  const scrollRef = useRef<ScrollView>(null);

  const handleModeChange = useCallback((newMode: CameraMode) => {
    if (newMode !== mode) {
      try {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      } catch {}
      setMode(newMode);
      setShowProPanel(newMode === 'pro');
    }
  }, [mode, setMode, setShowProPanel]);

  useEffect(() => {
    const idx = ([...CAMERA_MODES] as typeof CAMERA_MODES[number][]).findIndex((m) => m.id === mode);
    if (scrollRef.current && idx >= 0) {
      const offset = idx * MODE_ITEM_WIDTH - (LAYOUT.SCREEN_WIDTH / 2 - MODE_ITEM_WIDTH / 2);
      scrollRef.current.scrollTo({ x: Math.max(0, offset), animated: true });
    }
  }, [mode]);

  return (
    <View style={styles.container}>
      <ScrollView
        ref={scrollRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        snapToInterval={MODE_ITEM_WIDTH}
        decelerationRate="fast"
      >
        {CAMERA_MODES.map((m) => (
          <ModeItem
            key={m.id}
            mode={m}
            isActive={mode === m.id}
            onPress={() => handleModeChange(m.id)}
          />
        ))}
      </ScrollView>
    </View>
  );
};

interface ModeItemProps {
  mode: (typeof CAMERA_MODES)[number];
  isActive: boolean;
  onPress: () => void;
}

const ModeItem: React.FC<ModeItemProps> = ({ mode, isActive, onPress }) => {
  const scale = useSharedValue(1);
  const opacity = useSharedValue(isActive ? 1 : 0.5);

  useEffect(() => {
    opacity.value = withTiming(isActive ? 1 : 0.5, { duration: ANIMATION.DURATION_NORMAL });
    scale.value = withSpring(isActive ? 1 : 0.9, ANIMATION.SPRING_SNAPPY);
  }, [isActive]);

  const textStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));

  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.7}
      style={styles.modeItem}
    >
      <Animated.View style={[styles.modeContent, textStyle]}>
        <Text style={[styles.modeLabel, isActive && styles.modeLabelActive]}>
          {mode.label}
        </Text>
        {isActive && <View style={styles.activeIndicator} />}
      </Animated.View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    height: LAYOUT.MODE_SELECTOR_HEIGHT,
    marginBottom: 12,
  },
  scrollContent: {
    paddingHorizontal: LAYOUT.SCREEN_WIDTH / 2 - MODE_ITEM_WIDTH / 2,
    alignItems: 'center',
  },
  modeItem: {
    width: MODE_ITEM_WIDTH,
    height: LAYOUT.MODE_SELECTOR_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modeContent: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  modeLabel: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 1,
  },
  modeLabelActive: {
    color: COLORS.accent,
    fontWeight: '700',
  },
  activeIndicator: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.accent,
    marginTop: 4,
  },
});

export default React.memo(ModeSelector);
