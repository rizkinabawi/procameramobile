import React from 'react';
import { View, TouchableOpacity, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS } from '../utils/constants';
import { useCameraStore } from '../store/useCameraStore';

const TopBar: React.FC = () => {
  const insets = useSafeAreaInsets();
  const flash            = useCameraStore((s) => s.flash);
  const cycleFlash       = useCameraStore((s) => s.cycleFlash);
  const showGrid         = useCameraStore((s) => s.showGrid);
  const toggleGrid       = useCameraStore((s) => s.toggleGrid);
  const showSettings     = useCameraStore((s) => s.showSettings);
  const setShowSettings  = useCameraStore((s) => s.setShowSettings);
  const showHistogram    = useCameraStore((s) => s.showHistogram);
  const toggleHistogram  = useCameraStore((s) => s.toggleHistogram);
  const mode             = useCameraStore((s) => s.mode);
  const pictureProfile   = useCameraStore((s) => s.pictureProfile);
  const isRecording      = useCameraStore((s) => s.isRecording);

  const flashIcon: Record<string, string> = {
    off: 'flash-off', on: 'flash', auto: 'flash', torch: 'flashlight',
  };

  const modeColor = (isRecording || mode === 'video' || mode === 'timelapse')
    ? COLORS.red : COLORS.accent;

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* ── Main icon row ── */}
      <View style={styles.row}>

        {/* Left group */}
        <View style={styles.group}>
          <TouchableOpacity style={styles.iconBtn} onPress={cycleFlash}>
            <Ionicons name={flashIcon[flash] as any} size={20} color={flash === 'off' ? COLORS.textSecondary : COLORS.accent} />
            {flash === 'auto' && <Text style={styles.autoLabel}>A</Text>}
          </TouchableOpacity>

          <TouchableOpacity style={styles.iconBtn} onPress={toggleGrid}>
            <Ionicons name="grid-outline" size={18} color={showGrid ? COLORS.accent : COLORS.textSecondary} />
          </TouchableOpacity>

          <TouchableOpacity style={styles.iconBtn} onPress={toggleHistogram}>
            <Ionicons name="stats-chart-outline" size={17} color={showHistogram ? COLORS.accent : COLORS.textSecondary} />
          </TouchableOpacity>
        </View>

        {/* Center: mode + profile */}
        <View style={styles.center}>
          <View style={[styles.modeDot, { backgroundColor: modeColor }]} />
          <Text style={styles.modeName}>{mode.toUpperCase()}</Text>
          {pictureProfile !== 'STD' && (
            <View style={styles.profileChip}>
              <Text style={styles.profileChipText}>{pictureProfile}</Text>
            </View>
          )}
        </View>

        {/* Right group */}
        <View style={styles.group}>
          <TouchableOpacity style={styles.iconBtn} onPress={() => setShowSettings(!showSettings)}>
            <Ionicons name="settings-outline" size={20} color={showSettings ? COLORS.accent : COLORS.textSecondary} />
          </TouchableOpacity>
        </View>
      </View>

      {/* ── Divider ── */}
      <View style={styles.divider} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#0A0A0A',
    borderBottomWidth: 0.5,
    borderBottomColor: 'rgba(255,255,255,0.07)',
    zIndex: 20,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 44,
    paddingHorizontal: 10,
  },
  group: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    minWidth: 80,
  },
  center: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flex: 1,
    justifyContent: 'center',
  },
  iconBtn: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    borderRadius: 8,
  },
  autoLabel: {
    color: COLORS.accent,
    fontSize: 8,
    fontWeight: '700',
    position: 'absolute',
    bottom: 5,
    right: 5,
  },
  modeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  modeName: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.5,
  },
  profileChip: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    backgroundColor: COLORS.accentDim,
    borderRadius: 4,
  },
  profileChipText: {
    color: COLORS.accent,
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  divider: {
    height: 0,
  },
});

export default React.memo(TopBar);
