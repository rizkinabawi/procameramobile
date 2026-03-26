import React from 'react';
import { View, TouchableOpacity, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';
import { COLORS, LAYOUT } from '../utils/constants';
import { useCameraStore } from '../store/useCameraStore';

const TopBar: React.FC = () => {
  const flash = useCameraStore((s) => s.flash);
  const cycleFlash = useCameraStore((s) => s.cycleFlash);
  const aspectRatio = useCameraStore((s) => s.aspectRatio);
  const cycleAspectRatio = useCameraStore((s) => s.cycleAspectRatio);
  const showGrid = useCameraStore((s) => s.showGrid);
  const toggleGrid = useCameraStore((s) => s.toggleGrid);
  const showSettings = useCameraStore((s) => s.showSettings);
  const setShowSettings = useCameraStore((s) => s.setShowSettings);
  const showHistogram = useCameraStore((s) => s.showHistogram);
  const toggleHistogram = useCameraStore((s) => s.toggleHistogram);
  const mode = useCameraStore((s) => s.mode);

  const flashIcons: Record<string, string> = {
    off: 'flash-off',
    on: 'flash',
    auto: 'flash',
  };

  return (
    <View style={styles.container}>
      <View style={styles.bar}>
        {/* Flash toggle */}
        <TouchableOpacity style={styles.iconBtn} onPress={cycleFlash}>
          <Ionicons
            name={flashIcons[flash] as any}
            size={22}
            color={flash === 'off' ? COLORS.textSecondary : COLORS.accent}
          />
          {flash === 'auto' && (
            <Text style={styles.autoLabel}>A</Text>
          )}
        </TouchableOpacity>

        {/* Grid toggle */}
        <TouchableOpacity style={styles.iconBtn} onPress={toggleGrid}>
          <Ionicons
            name="grid-outline"
            size={20}
            color={showGrid ? COLORS.accent : COLORS.textSecondary}
          />
        </TouchableOpacity>

        {/* Aspect ratio */}
        <TouchableOpacity style={styles.ratioBtn} onPress={cycleAspectRatio}>
          <Text style={styles.ratioText}>{aspectRatio}</Text>
        </TouchableOpacity>

        {/* Histogram toggle */}
        <TouchableOpacity style={styles.iconBtn} onPress={toggleHistogram}>
          <Ionicons
            name="stats-chart-outline"
            size={18}
            color={showHistogram ? COLORS.accent : COLORS.textSecondary}
          />
        </TouchableOpacity>

        {/* Settings */}
        <TouchableOpacity
          style={styles.iconBtn}
          onPress={() => setShowSettings(!showSettings)}
        >
          <Ionicons
            name="settings-outline"
            size={20}
            color={COLORS.textSecondary}
          />
        </TouchableOpacity>
      </View>

      {/* Mode indicator */}
      <View style={styles.modeIndicator}>
        <View style={[styles.modeDot, { backgroundColor: mode === 'video' || mode === 'timelapse' ? COLORS.red : COLORS.accent }]} />
        <Text style={styles.modeName}>{mode.toUpperCase()}</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingTop: 50,
    paddingHorizontal: 16,
    zIndex: 20,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: LAYOUT.TOP_BAR_HEIGHT,
    backgroundColor: 'rgba(10, 10, 10, 0.7)',
    borderRadius: 16,
    paddingHorizontal: 12,
    borderWidth: 0.5,
    borderColor: 'rgba(255, 255, 255, 0.06)',
  },
  iconBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  autoLabel: {
    color: COLORS.accent,
    fontSize: 9,
    fontWeight: '700',
    marginLeft: -2,
    marginTop: -8,
  },
  ratioBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  ratioText: {
    color: COLORS.textPrimary,
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  modeIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
    gap: 6,
  },
  modeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  modeName: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 1.5,
  },
});

export default React.memo(TopBar);
