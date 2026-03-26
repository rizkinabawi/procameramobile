import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Switch,
  ScrollView,
  Platform,
} from 'react-native';
import Animated, {
  SlideInRight,
  SlideOutRight,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../utils/constants';
import { useCameraStore } from '../store/useCameraStore';

interface SettingsPanelProps {
  onClose: () => void;
}

const SettingsPanel: React.FC<SettingsPanelProps> = ({ onClose }) => {
  const showGrid = useCameraStore((s) => s.showGrid);
  const toggleGrid = useCameraStore((s) => s.toggleGrid);
  const showHistogram = useCameraStore((s) => s.showHistogram);
  const toggleHistogram = useCameraStore((s) => s.toggleHistogram);
  const showLevel = useCameraStore((s) => s.showLevel);
  const toggleLevel = useCameraStore((s) => s.toggleLevel);
  const aspectRatio = useCameraStore((s) => s.aspectRatio);
  const cycleAspectRatio = useCameraStore((s) => s.cycleAspectRatio);
  const flash = useCameraStore((s) => s.flash);
  const cycleFlash = useCameraStore((s) => s.cycleFlash);

  return (
    <Animated.View
      entering={SlideInRight.duration(250)}
      exiting={SlideOutRight.duration(200)}
      style={styles.container}
    >
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>SETTINGS</Text>
        <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
          <Ionicons name="close" size={22} color={COLORS.textSecondary} />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Viewfinder Section */}
        <Text style={styles.sectionTitle}>VIEWFINDER</Text>
        <View style={styles.section}>
          <SettingRow
            icon="grid-outline"
            label="Grid Overlay"
            subtitle="Rule of thirds"
            toggle
            value={showGrid}
            onToggle={toggleGrid}
          />
          <SettingRow
            icon="stats-chart-outline"
            label="Histogram"
            subtitle="RGB histogram overlay"
            toggle
            value={showHistogram}
            onToggle={toggleHistogram}
          />
          <SettingRow
            icon="navigate-outline"
            label="Level Indicator"
            subtitle="Gyroscope horizon line"
            toggle
            value={showLevel}
            onToggle={toggleLevel}
          />
        </View>

        {/* Capture Section */}
        <Text style={styles.sectionTitle}>CAPTURE</Text>
        <View style={styles.section}>
          <SettingRow
            icon="resize-outline"
            label="Aspect Ratio"
            subtitle={`Current: ${aspectRatio}`}
            onPress={cycleAspectRatio}
            rightText={aspectRatio}
          />
          <SettingRow
            icon="flash-outline"
            label="Flash Mode"
            subtitle={`Current: ${flash}`}
            onPress={cycleFlash}
            rightText={flash.toUpperCase()}
          />
        </View>

        {/* About Section */}
        <Text style={styles.sectionTitle}>ABOUT</Text>
        <View style={styles.section}>
          <SettingRow
            icon="camera-outline"
            label="Pro Camera"
            subtitle="Sony-Style Camera App"
            rightText="v1.0"
          />
          <SettingRow
            icon="code-slash-outline"
            label="Built with"
            subtitle="React Native + Expo"
          />
        </View>
      </ScrollView>
    </Animated.View>
  );
};

// ============================================================
// Setting Row
// ============================================================
interface SettingRowProps {
  icon: string;
  label: string;
  subtitle?: string;
  toggle?: boolean;
  value?: boolean;
  onToggle?: () => void;
  onPress?: () => void;
  rightText?: string;
}

const SettingRow: React.FC<SettingRowProps> = ({
  icon,
  label,
  subtitle,
  toggle,
  value,
  onToggle,
  onPress,
  rightText,
}) => {
  const Wrapper = onPress ? TouchableOpacity : View;

  return (
    <Wrapper
      style={styles.row}
      {...(onPress ? { onPress, activeOpacity: 0.6 } : {})}
    >
      <View style={styles.rowIcon}>
        <Ionicons name={icon as any} size={18} color={COLORS.textSecondary} />
      </View>
      <View style={styles.rowContent}>
        <Text style={styles.rowLabel}>{label}</Text>
        {subtitle && <Text style={styles.rowSubtitle}>{subtitle}</Text>}
      </View>
      {toggle && (
        <Switch
          value={value}
          onValueChange={onToggle}
          trackColor={{
            false: 'rgba(255, 255, 255, 0.08)',
            true: COLORS.accentDim,
          }}
          thumbColor={value ? COLORS.accent : COLORS.gray500}
          ios_backgroundColor="rgba(255, 255, 255, 0.08)"
        />
      )}
      {rightText && !toggle && (
        <View style={styles.rightBadge}>
          <Text style={styles.rightText}>{rightText}</Text>
        </View>
      )}
    </Wrapper>
  );
};

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: COLORS.bg,
    zIndex: 100,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Platform.OS === 'ios' ? 56 : 40,
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 0.5,
    borderBottomColor: 'rgba(255, 255, 255, 0.06)',
  },
  title: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 2,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollView: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 40,
  },
  sectionTitle: {
    color: COLORS.textTertiary,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 2,
    marginBottom: 8,
    marginTop: 20,
  },
  section: {
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderRadius: 14,
    borderWidth: 0.5,
    borderColor: 'rgba(255, 255, 255, 0.06)',
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderBottomWidth: 0.5,
    borderBottomColor: 'rgba(255, 255, 255, 0.04)',
  },
  rowIcon: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  rowContent: {
    flex: 1,
  },
  rowLabel: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '500',
  },
  rowSubtitle: {
    color: COLORS.textTertiary,
    fontSize: 11,
    marginTop: 2,
  },
  rightBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: 'rgba(232, 116, 14, 0.12)',
  },
  rightText: {
    color: COLORS.accent,
    fontSize: 12,
    fontWeight: '600',
  },
});

export default React.memo(SettingsPanel);
