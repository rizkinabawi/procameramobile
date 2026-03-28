import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  Switch, ScrollView, Platform,
} from 'react-native';
import Animated, { SlideInRight, SlideOutRight } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS } from '../utils/constants';
import { useCameraStore, PictureProfile, VideoResolution, VideoFps, PhotoQuality } from '../store/useCameraStore';

// ── Sony-style Picture Profiles ──────────────────────────────
export const PICTURE_PROFILES: {
  id: PictureProfile;
  label: string;
  desc: string;
  tint: string | null;
  defaultIso: number;
  defaultWb: number;
  defaultEv: number;
}[] = [
  { id: 'STD',  label: 'Standard',  desc: 'Balanced, general purpose',        tint: null,                        defaultIso: 400,  defaultWb: 5500, defaultEv: 0 },
  { id: 'VIVID',label: 'Vivid',     desc: 'High saturation & contrast',        tint: 'rgba(255,220,0,0.06)',       defaultIso: 200,  defaultWb: 5800, defaultEv: 0.3 },
  { id: 'NTRL', label: 'Neutral',   desc: 'Low saturation, flat tones',        tint: 'rgba(0,0,0,0.06)',           defaultIso: 400,  defaultWb: 5200, defaultEv: -0.3 },
  { id: 'CLEAR',label: 'Clear',     desc: 'Natural & slightly bright',         tint: 'rgba(255,255,255,0.04)',     defaultIso: 200,  defaultWb: 5500, defaultEv: 0.3 },
  { id: 'DEEP', label: 'Deep',      desc: 'Rich deep colors, high contrast',   tint: 'rgba(0,20,80,0.07)',         defaultIso: 100,  defaultWb: 6000, defaultEv: -0.3 },
  { id: 'PORT', label: 'Portrait',  desc: 'Warm, soft skin tones',             tint: 'rgba(255,150,80,0.07)',      defaultIso: 200,  defaultWb: 4800, defaultEv: 0.3 },
  { id: 'LAND', label: 'Landscape', desc: 'Deep blues & greens',               tint: 'rgba(0,80,200,0.06)',        defaultIso: 100,  defaultWb: 6500, defaultEv: 0 },
  { id: 'SUNS', label: 'Sunset',    desc: 'Warm orange & red tones',            tint: 'rgba(255,80,0,0.08)',        defaultIso: 200,  defaultWb: 4200, defaultEv: 0 },
  { id: 'NITE', label: 'Night',     desc: 'Dark scene, cool blue',              tint: 'rgba(0,0,80,0.06)',          defaultIso: 3200, defaultWb: 3800, defaultEv: -0.5 },
  { id: 'SLOG', label: 'S-Log3',    desc: 'Flat log gamma (cinema grade)',      tint: 'rgba(0,0,0,0.15)',           defaultIso: 800,  defaultWb: 5500, defaultEv: -0.5 },
];

const VIDEO_RESOLUTIONS: { value: VideoResolution; label: string; desc: string }[] = [
  { value: '2160p', label: '4K', desc: '3840 × 2160 (where supported)' },
  { value: '1080p', label: 'FHD', desc: '1920 × 1080 Full HD' },
  { value: '720p',  label: 'HD',  desc: '1280 × 720 HD Ready' },
  { value: '480p',  label: 'SD',  desc: '854 × 480 Standard' },
];

const VIDEO_FPS_OPTIONS: { value: VideoFps; label: string; desc: string }[] = [
  { value: 24,  label: '24fps', desc: 'Cinema look' },
  { value: 30,  label: '30fps', desc: 'Standard video' },
  { value: 60,  label: '60fps', desc: 'Smooth motion' },
  { value: 120, label: '120fps', desc: 'Slow motion (device dependent)' },
];

const PHOTO_QUALITY_OPTIONS: { value: PhotoQuality; label: string; desc: string; q: number }[] = [
  { value: 'max',    label: 'Maximum', desc: 'Full resolution, largest file', q: 1.0 },
  { value: 'high',   label: 'High',    desc: 'High quality, balanced',        q: 0.92 },
  { value: 'medium', label: 'Medium',  desc: 'Smaller file size',             q: 0.75 },
  { value: 'low',    label: 'Low',     desc: 'Smallest file size',            q: 0.5 },
];

// ── Section chooser ───────────────────────────────────────────
type Section = 'main' | 'profiles' | 'video' | 'photo';

interface SettingsPanelProps {
  onClose: () => void;
}

const SettingsPanel: React.FC<SettingsPanelProps> = ({ onClose }) => {
  const insets = useSafeAreaInsets();
  const [section, setSection] = useState<Section>('main');

  const showGrid          = useCameraStore((s) => s.showGrid);
  const toggleGrid        = useCameraStore((s) => s.toggleGrid);
  const showHistogram     = useCameraStore((s) => s.showHistogram);
  const toggleHistogram   = useCameraStore((s) => s.toggleHistogram);
  const showLevel         = useCameraStore((s) => s.showLevel);
  const toggleLevel       = useCameraStore((s) => s.toggleLevel);
  const aspectRatio       = useCameraStore((s) => s.aspectRatio);
  const cycleAspectRatio  = useCameraStore((s) => s.cycleAspectRatio);
  const flash             = useCameraStore((s) => s.flash);
  const cycleFlash        = useCameraStore((s) => s.cycleFlash);
  const rawCapture        = useCameraStore((s) => s.rawCapture);
  const setRawCapture     = useCameraStore((s) => s.setRawCapture);
  const pictureProfile    = useCameraStore((s) => s.pictureProfile);
  const setPictureProfile = useCameraStore((s) => s.setPictureProfile);
  const setIso            = useCameraStore((s) => s.setIso);
  const setWhiteBalance   = useCameraStore((s) => s.setWhiteBalance);
  const setExposureCompensation = useCameraStore((s) => s.setExposureCompensation);
  const videoResolution   = useCameraStore((s) => s.videoResolution);
  const setVideoResolution = useCameraStore((s) => s.setVideoResolution);
  const videoFps          = useCameraStore((s) => s.videoFps);
  const setVideoFps       = useCameraStore((s) => s.setVideoFps);
  const photoQuality      = useCameraStore((s) => s.photoQuality);
  const setPhotoQuality   = useCameraStore((s) => s.setPhotoQuality);

  const headerPaddingTop = insets.top + 12;

  const selectProfile = (p: typeof PICTURE_PROFILES[0]) => {
    setPictureProfile(p.id);
    setIso(p.defaultIso);
    setWhiteBalance(p.defaultWb);
    setExposureCompensation(p.defaultEv);
    setSection('main');
  };

  return (
    <Animated.View
      entering={SlideInRight.duration(250)}
      exiting={SlideOutRight.duration(200)}
      style={styles.container}
    >
      {/* Header */}
      <View style={[styles.header, { paddingTop: headerPaddingTop }]}>
        {section !== 'main' ? (
          <TouchableOpacity style={styles.backBtn} onPress={() => setSection('main')}>
            <Ionicons name="chevron-back" size={22} color={COLORS.white} />
          </TouchableOpacity>
        ) : (
          <View style={{ width: 36 }} />
        )}
        <Text style={styles.title}>
          {section === 'main' ? 'SETTINGS'
            : section === 'profiles' ? 'PICTURE PROFILES'
            : section === 'video' ? 'VIDEO SETTINGS'
            : 'PHOTO SETTINGS'}
        </Text>
        <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
          <Ionicons name="close" size={22} color={COLORS.textSecondary} />
        </TouchableOpacity>
      </View>

      {/* ── Main settings ─────────────────────────────── */}
      {section === 'main' && (
        <ScrollView style={styles.scrollView} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>

          {/* VIEWFINDER */}
          <Text style={styles.sectionTitle}>VIEWFINDER</Text>
          <View style={styles.section}>
            <SettingRow icon="grid-outline" label="Grid Overlay" subtitle="Rule of thirds" toggle value={showGrid} onToggle={toggleGrid} />
            <SettingRow icon="stats-chart-outline" label="Histogram" subtitle="RGB histogram overlay" toggle value={showHistogram} onToggle={toggleHistogram} />
            <SettingRow icon="navigate-outline" label="Level Indicator" subtitle="Real accelerometer horizon" toggle value={showLevel} onToggle={toggleLevel} />
          </View>

          {/* PICTURE */}
          <Text style={styles.sectionTitle}>PICTURE</Text>
          <View style={styles.section}>
            <SettingRow
              icon="color-palette-outline" label="Picture Profile"
              subtitle={PICTURE_PROFILES.find(p => p.id === pictureProfile)?.label ?? pictureProfile}
              rightText={pictureProfile} onPress={() => setSection('profiles')}
            />
            <SettingRow
              icon="image-outline" label="Photo Quality"
              subtitle={PHOTO_QUALITY_OPTIONS.find(q => q.value === photoQuality)?.desc}
              rightText={PHOTO_QUALITY_OPTIONS.find(q => q.value === photoQuality)?.label}
              onPress={() => setSection('photo')}
            />
            <SettingRow icon="document-outline" label="RAW Capture" subtitle="Max quality JPEG + full EXIF" toggle value={rawCapture} onToggle={() => setRawCapture(!rawCapture)} />
          </View>

          {/* VIDEO */}
          <Text style={styles.sectionTitle}>VIDEO</Text>
          <View style={styles.section}>
            <SettingRow
              icon="videocam-outline" label="Resolution"
              subtitle={VIDEO_RESOLUTIONS.find(r => r.value === videoResolution)?.desc}
              rightText={VIDEO_RESOLUTIONS.find(r => r.value === videoResolution)?.label}
              onPress={() => setSection('video')}
            />
            <SettingRow
              icon="timer-outline" label="Frame Rate"
              subtitle={VIDEO_FPS_OPTIONS.find(f => f.value === videoFps)?.desc}
              rightText={`${videoFps}fps`}
              onPress={() => setSection('video')}
            />
          </View>

          {/* CAPTURE */}
          <Text style={styles.sectionTitle}>CAPTURE</Text>
          <View style={styles.section}>
            <SettingRow icon="resize-outline" label="Aspect Ratio" subtitle={`Current: ${aspectRatio}`} onPress={cycleAspectRatio} rightText={aspectRatio} />
            <SettingRow icon="flash-outline" label="Flash Mode" subtitle={`Current: ${flash}`} onPress={cycleFlash} rightText={flash.toUpperCase()} />
          </View>

          {/* ABOUT */}
          <Text style={styles.sectionTitle}>ABOUT</Text>
          <View style={styles.section}>
            <SettingRow icon="camera-outline" label="Pro Camera α" subtitle="Sony-Style Camera App" rightText="v2.0" />
            <SettingRow icon="folder-outline" label="Save location" subtitle="ProCameraSony album" />
          </View>
        </ScrollView>
      )}

      {/* ── Picture Profiles ──────────────────────────── */}
      {section === 'profiles' && (
        <ScrollView style={styles.scrollView} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <Text style={styles.sectionTitle}>SELECT PROFILE</Text>
          <View style={styles.section}>
            {PICTURE_PROFILES.map((p, i) => (
              <TouchableOpacity
                key={p.id}
                style={[styles.profileRow, pictureProfile === p.id && styles.profileRowActive, i === PICTURE_PROFILES.length - 1 && { borderBottomWidth: 0 }]}
                onPress={() => selectProfile(p)}
                activeOpacity={0.7}
              >
                <View style={[styles.profileDot, { backgroundColor: pictureProfile === p.id ? COLORS.accent : 'transparent', borderColor: pictureProfile === p.id ? COLORS.accent : 'rgba(255,255,255,0.2)' }]} />
                <View style={styles.profileInfo}>
                  <View style={styles.profileLabelRow}>
                    <Text style={[styles.profileCode, pictureProfile === p.id && { color: COLORS.accent }]}>{p.id}</Text>
                    <Text style={[styles.profileName, pictureProfile === p.id && { color: COLORS.white }]}>{p.label}</Text>
                  </View>
                  <Text style={styles.profileDesc}>{p.desc}</Text>
                  <Text style={styles.profilePreset}>ISO {p.defaultIso} · WB {p.defaultWb}K · EV {p.defaultEv > 0 ? '+' : ''}{p.defaultEv}</Text>
                </View>
                {pictureProfile === p.id && (
                  <Ionicons name="checkmark" size={18} color={COLORS.accent} />
                )}
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>
      )}

      {/* ── Video Settings ────────────────────────────── */}
      {section === 'video' && (
        <ScrollView style={styles.scrollView} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <Text style={styles.sectionTitle}>RESOLUTION</Text>
          <View style={styles.section}>
            {VIDEO_RESOLUTIONS.map((r, i) => (
              <TouchableOpacity
                key={r.value}
                style={[styles.optionRow, videoResolution === r.value && styles.optionRowActive, i === VIDEO_RESOLUTIONS.length - 1 && { borderBottomWidth: 0 }]}
                onPress={() => setVideoResolution(r.value)}
                activeOpacity={0.7}
              >
                <View style={styles.optionLeft}>
                  <Text style={[styles.optionLabel, videoResolution === r.value && { color: COLORS.accent }]}>{r.label}</Text>
                  <Text style={styles.optionDesc}>{r.desc}</Text>
                </View>
                {videoResolution === r.value && <Ionicons name="checkmark" size={18} color={COLORS.accent} />}
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.sectionTitle}>FRAME RATE</Text>
          <View style={styles.section}>
            {VIDEO_FPS_OPTIONS.map((f, i) => (
              <TouchableOpacity
                key={f.value}
                style={[styles.optionRow, videoFps === f.value && styles.optionRowActive, i === VIDEO_FPS_OPTIONS.length - 1 && { borderBottomWidth: 0 }]}
                onPress={() => setVideoFps(f.value)}
                activeOpacity={0.7}
              >
                <View style={styles.optionLeft}>
                  <Text style={[styles.optionLabel, videoFps === f.value && { color: COLORS.accent }]}>{f.label}</Text>
                  <Text style={styles.optionDesc}>{f.desc}</Text>
                </View>
                {videoFps === f.value && <Ionicons name="checkmark" size={18} color={COLORS.accent} />}
              </TouchableOpacity>
            ))}
          </View>
          <Text style={styles.note}>⚠ FPS and 4K availability depend on device hardware capability.</Text>
        </ScrollView>
      )}

      {/* ── Photo Quality ─────────────────────────────── */}
      {section === 'photo' && (
        <ScrollView style={styles.scrollView} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <Text style={styles.sectionTitle}>PHOTO QUALITY</Text>
          <View style={styles.section}>
            {PHOTO_QUALITY_OPTIONS.map((q, i) => (
              <TouchableOpacity
                key={q.value}
                style={[styles.optionRow, photoQuality === q.value && styles.optionRowActive, i === PHOTO_QUALITY_OPTIONS.length - 1 && { borderBottomWidth: 0 }]}
                onPress={() => setPhotoQuality(q.value)}
                activeOpacity={0.7}
              >
                <View style={styles.optionLeft}>
                  <Text style={[styles.optionLabel, photoQuality === q.value && { color: COLORS.accent }]}>{q.label}</Text>
                  <Text style={styles.optionDesc}>{q.desc}</Text>
                </View>
                {photoQuality === q.value && <Ionicons name="checkmark" size={18} color={COLORS.accent} />}
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>
      )}
    </Animated.View>
  );
};

// ── Setting Row ───────────────────────────────────────────────
interface SettingRowProps {
  icon: string; label: string; subtitle?: string;
  toggle?: boolean; value?: boolean; onToggle?: () => void;
  onPress?: () => void; rightText?: string;
}

const SettingRow: React.FC<SettingRowProps> = ({ icon, label, subtitle, toggle, value, onToggle, onPress, rightText }) => {
  const Wrapper = onPress ? TouchableOpacity : View;
  return (
    <Wrapper style={styles.row} {...(onPress ? { onPress, activeOpacity: 0.6 } : {})}>
      <View style={styles.rowIcon}>
        <Ionicons name={icon as any} size={18} color={COLORS.textSecondary} />
      </View>
      <View style={styles.rowContent}>
        <Text style={styles.rowLabel}>{label}</Text>
        {subtitle && <Text style={styles.rowSubtitle}>{subtitle}</Text>}
      </View>
      {toggle && (
        <Switch value={value} onValueChange={onToggle}
          trackColor={{ false: 'rgba(255,255,255,0.08)', true: COLORS.accentDim }}
          thumbColor={value ? COLORS.accent : COLORS.gray500}
          ios_backgroundColor="rgba(255,255,255,0.08)"
        />
      )}
      {rightText && !toggle && (
        <View style={styles.rightBadge}>
          <Text style={styles.rightText}>{rightText}</Text>
          {onPress && <Ionicons name="chevron-forward" size={14} color={COLORS.accent} style={{ marginLeft: 2 }} />}
        </View>
      )}
    </Wrapper>
  );
};

const styles = StyleSheet.create({
  container: { ...StyleSheet.absoluteFillObject, backgroundColor: COLORS.bg, zIndex: 100 },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingBottom: 16,
    borderBottomWidth: 0.5, borderBottomColor: 'rgba(255,255,255,0.06)',
  },
  backBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.06)', alignItems: 'center', justifyContent: 'center' },
  title: { color: COLORS.textPrimary, fontSize: 14, fontWeight: '700', letterSpacing: 2 },
  closeBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.06)', alignItems: 'center', justifyContent: 'center' },
  scrollView: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 60 },
  sectionTitle: { color: COLORS.textTertiary, fontSize: 10, fontWeight: '700', letterSpacing: 2, marginBottom: 8, marginTop: 20 },
  section: { backgroundColor: 'rgba(255,255,255,0.03)', borderRadius: 14, borderWidth: 0.5, borderColor: 'rgba(255,255,255,0.06)', overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 14, borderBottomWidth: 0.5, borderBottomColor: 'rgba(255,255,255,0.04)' },
  rowIcon: { width: 32, height: 32, borderRadius: 8, backgroundColor: 'rgba(255,255,255,0.06)', alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  rowContent: { flex: 1 },
  rowLabel: { color: COLORS.textPrimary, fontSize: 14, fontWeight: '500' },
  rowSubtitle: { color: COLORS.textTertiary, fontSize: 11, marginTop: 2 },
  rightBadge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, backgroundColor: 'rgba(232,116,14,0.12)' },
  rightText: { color: COLORS.accent, fontSize: 12, fontWeight: '600' },
  // Profile rows
  profileRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 12, borderBottomWidth: 0.5, borderBottomColor: 'rgba(255,255,255,0.04)' },
  profileRowActive: { backgroundColor: 'rgba(232,116,14,0.06)' },
  profileDot: { width: 12, height: 12, borderRadius: 6, borderWidth: 1.5, marginRight: 12 },
  profileInfo: { flex: 1 },
  profileLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 2 },
  profileCode: { color: COLORS.textSecondary, fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  profileName: { color: COLORS.textPrimary, fontSize: 14, fontWeight: '600' },
  profileDesc: { color: COLORS.textTertiary, fontSize: 11 },
  profilePreset: { color: COLORS.textTertiary, fontSize: 10, marginTop: 2, fontFamily: 'Courier' },
  // Option rows
  optionRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 14, borderBottomWidth: 0.5, borderBottomColor: 'rgba(255,255,255,0.04)' },
  optionRowActive: { backgroundColor: 'rgba(232,116,14,0.06)' },
  optionLeft: { flex: 1 },
  optionLabel: { color: COLORS.textPrimary, fontSize: 14, fontWeight: '600' },
  optionDesc: { color: COLORS.textTertiary, fontSize: 11, marginTop: 2 },
  note: { color: COLORS.textTertiary, fontSize: 11, marginTop: 16, textAlign: 'center', lineHeight: 16 },
});

export default React.memo(SettingsPanel);
