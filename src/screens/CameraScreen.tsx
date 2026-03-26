import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  StyleSheet,
  TouchableWithoutFeedback,
  Platform,
  Text,
  Pressable,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSequence,
  withRepeat,
  Easing,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { COLORS, LAYOUT } from '../utils/constants';
import { useCameraStore } from '../store/useCameraStore';
import {
  formatTime,
  getWhiteBalanceTint,
  getIsoBrightness,
  getExposureBrightness,
} from '../utils/helpers';

// Components
import TopBar from '../components/TopBar';
import ModeSelector from '../components/ModeSelector';
import ShutterButton from '../components/ShutterButton';
import GalleryThumbnail from '../components/GalleryThumbnail';
import GridOverlay from '../components/GridOverlay';
import FocusRing from '../components/FocusRing';
import Histogram from '../components/Histogram';
import LevelIndicator from '../components/LevelIndicator';
import BurstCounter from '../components/BurstCounter';
import ZoomSlider from '../components/ZoomSlider';
import ProControls from '../components/ProControls';
import TimelapseControls from '../components/TimelapseControls';
import SettingsPanel from '../components/SettingsPanel';
import GalleryScreen from './GalleryScreen';

// ============================================================
// RecordingIndicator subcomponent
// ============================================================
const RecordingIndicator: React.FC = () => {
  const isRecording = useCameraStore((s) => s.isRecording);
  const recordingTime = useCameraStore((s) => s.recordingTime);
  const setRecordingTime = useCameraStore((s) => s.setRecordingTime);
  const mode = useCameraStore((s) => s.mode);

  const dotOpacity = useSharedValue(1);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (isRecording && mode === 'video') {
      setRecordingTime(0);
      timerRef.current = setInterval(() => {
        useCameraStore.getState().setRecordingTime(
          useCameraStore.getState().recordingTime + 1
        );
      }, 1000);

      dotOpacity.value = withRepeat(
        withSequence(
          withTiming(0.2, { duration: 600, easing: Easing.inOut(Easing.ease) }),
          withTiming(1, { duration: 600, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        true
      );
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      dotOpacity.value = withTiming(1, { duration: 200 });
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isRecording, mode]);

  const dotStyle = useAnimatedStyle(() => ({
    opacity: dotOpacity.value,
  }));

  if (!isRecording || mode !== 'video') return null;

  return (
    <View style={recStyles.container}>
      <Animated.View style={[recStyles.dot, dotStyle]} />
      <Text style={recStyles.time}>{formatTime(recordingTime)}</Text>
    </View>
  );
};

const recStyles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 120,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 8,
    zIndex: 15,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: COLORS.red,
  },
  time: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '600',
    fontFamily: 'Courier',
    letterSpacing: 1,
  },
});

// ============================================================
// ExposureInfo bar for Pro mode
// ============================================================
const ExposureInfo: React.FC = () => {
  const mode = useCameraStore((s) => s.mode);
  const iso = useCameraStore((s) => s.iso);
  const shutterSpeed = useCameraStore((s) => s.shutterSpeed);
  const whiteBalance = useCameraStore((s) => s.whiteBalance);
  const exposureCompensation = useCameraStore((s) => s.exposureCompensation);

  if (mode !== 'pro') return null;

  const ssDisplay = shutterSpeed <= 1 ? '1s' : `1/${shutterSpeed}`;
  const evDisplay =
    exposureCompensation > 0
      ? `+${exposureCompensation}`
      : `${exposureCompensation}`;

  return (
    <View style={expStyles.container}>
      <View style={expStyles.item}>
        <Text style={expStyles.label}>ISO</Text>
        <Text style={expStyles.value}>{iso}</Text>
      </View>
      <View style={expStyles.divider} />
      <View style={expStyles.item}>
        <Text style={expStyles.label}>SS</Text>
        <Text style={expStyles.value}>{ssDisplay}</Text>
      </View>
      <View style={expStyles.divider} />
      <View style={expStyles.item}>
        <Text style={expStyles.label}>WB</Text>
        <Text style={expStyles.value}>{whiteBalance}K</Text>
      </View>
      <View style={expStyles.divider} />
      <View style={expStyles.item}>
        <Text style={expStyles.label}>EV</Text>
        <Text style={expStyles.value}>{evDisplay}</Text>
      </View>
    </View>
  );
};

const expStyles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 8,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 12,
    gap: 12,
    zIndex: 10,
  },
  item: {
    alignItems: 'center',
  },
  label: {
    color: COLORS.textTertiary,
    fontSize: 8,
    fontWeight: '700',
    letterSpacing: 1,
    marginBottom: 2,
  },
  value: {
    color: COLORS.accent,
    fontSize: 12,
    fontWeight: '600',
    fontFamily: 'Courier',
  },
  divider: {
    width: 1,
    height: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
});

// ============================================================
// Main Camera Screen
// ============================================================
const CameraScreen: React.FC = () => {
  const mode = useCameraStore((s) => s.mode);
  const showGrid = useCameraStore((s) => s.showGrid);
  const focusPoint = useCameraStore((s) => s.focusPoint);
  const setFocusPoint = useCameraStore((s) => s.setFocusPoint);
  const toggleFacing = useCameraStore((s) => s.toggleFacing);
  const whiteBalance = useCameraStore((s) => s.whiteBalance);
  const iso = useCameraStore((s) => s.iso);
  const exposureCompensation = useCameraStore((s) => s.exposureCompensation);
  const zoom = useCameraStore((s) => s.zoom);
  const showProPanel = useCameraStore((s) => s.showProPanel);
  const setShowProPanel = useCameraStore((s) => s.setShowProPanel);
  const showSettings = useCameraStore((s) => s.showSettings);
  const setShowSettings = useCameraStore((s) => s.setShowSettings);

  const [showGallery, setShowGallery] = useState(false);
  const [showFocusRing, setShowFocusRing] = useState(false);
  const focusTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Handle tap on viewfinder for focus
  const handleViewfinderTap = useCallback(
    (event: any) => {
      const { locationX, locationY } = event.nativeEvent;
      setFocusPoint({ x: locationX, y: locationY });
      setShowFocusRing(true);

      if (focusTimerRef.current) {
        clearTimeout(focusTimerRef.current);
      }
      focusTimerRef.current = setTimeout(() => {
        setShowFocusRing(false);
        setFocusPoint(null);
      }, 2000);
    },
    [setFocusPoint]
  );

  // Simulate camera preview appearance
  const wbTint = getWhiteBalanceTint(whiteBalance);
  const isoBright = getIsoBrightness(iso);
  const evBright = getExposureBrightness(exposureCompensation);
  const combinedBrightness = Math.min(0.4, isoBright + evBright);

  return (
    <View style={styles.container}>
      <StatusBar style="light" translucent />

      {/* ===== Top bar ===== */}
      <TopBar />

      {/* ===== Camera viewfinder ===== */}
      <View style={styles.viewfinderContainer}>
        <TouchableWithoutFeedback onPress={handleViewfinderTap}>
          <View style={styles.viewfinder}>
            {/* Simulated camera feed background */}
            <View style={styles.cameraPreview}>
              {/* Dark gradient simulation */}
              <View style={styles.previewGradientBottom} />

              {/* WB tint overlay */}
              <View style={[styles.overlay, { backgroundColor: wbTint }]} />

              {/* ISO/EV brightness overlay */}
              {combinedBrightness > 0 && (
                <View
                  style={[
                    styles.overlay,
                    {
                      backgroundColor: `rgba(255, 255, 255, ${combinedBrightness})`,
                    },
                  ]}
                />
              )}

              {/* Night mode tint */}
              {mode === 'night' && (
                <View
                  style={[
                    styles.overlay,
                    { backgroundColor: 'rgba(20, 40, 80, 0.25)' },
                  ]}
                />
              )}

              {/* Portrait mode vignette */}
              {mode === 'portrait' && (
                <>
                  <View style={styles.vignetteTop} />
                  <View style={styles.vignetteBottom} />
                  <View style={styles.vignetteLeft} />
                  <View style={styles.vignetteRight} />
                </>
              )}

              {/* Viewfinder frame corners (Sony style) */}
              <View style={styles.frameCornerTL} />
              <View style={styles.frameCornerTR} />
              <View style={styles.frameCornerBL} />
              <View style={styles.frameCornerBR} />

              {/* Zoom level watermark */}
              <View style={styles.zoomBadge}>
                <Text style={styles.zoomBadgeText}>
                  {(0.5 + zoom * 4.5).toFixed(1)}×
                </Text>
              </View>

              {/* Camera model watermark */}
              <View style={styles.watermark}>
                <Text style={styles.watermarkText}>PRO CAM α</Text>
              </View>
            </View>

            {/* Overlays */}
            <GridOverlay visible={showGrid} />
            {focusPoint && (
              <FocusRing
                x={focusPoint.x}
                y={focusPoint.y}
                visible={showFocusRing}
              />
            )}
            <Histogram />
            <LevelIndicator />
            <BurstCounter />
            <RecordingIndicator />
            <ExposureInfo />
          </View>
        </TouchableWithoutFeedback>
      </View>

      {/* ===== Bottom controls ===== */}
      <View style={styles.bottomSection}>
        {/* Timelapse controls (visible only in timelapse mode) */}
        <TimelapseControls />

        {/* Zoom slider */}
        <ZoomSlider />

        {/* Mode selector */}
        <ModeSelector />

        {/* Shutter row */}
        <View style={styles.shutterRow}>
          {/* Gallery thumbnail */}
          <GalleryThumbnail onPress={() => setShowGallery(true)} />

          {/* Shutter button */}
          <ShutterButton />

          {/* Camera flip */}
          <Pressable style={styles.flipBtn} onPress={toggleFacing}>
            <Ionicons
              name="camera-reverse-outline"
              size={26}
              color={COLORS.textSecondary}
            />
          </Pressable>
        </View>

        {/* Pro mode toggle button */}
        {mode === 'pro' && (
          <Pressable
            style={styles.proToggle}
            onPress={() => setShowProPanel(!showProPanel)}
          >
            <Ionicons
              name={showProPanel ? 'chevron-down' : 'chevron-up'}
              size={18}
              color={COLORS.accent}
            />
            <Text style={styles.proToggleText}>
              {showProPanel ? 'HIDE CONTROLS' : 'SHOW CONTROLS'}
            </Text>
          </Pressable>
        )}
      </View>

      {/* ===== Pro controls panel ===== */}
      <ProControls />

      {/* ===== Settings panel (full screen overlay) ===== */}
      {showSettings && (
        <SettingsPanel onClose={() => setShowSettings(false)} />
      )}

      {/* ===== Gallery screen (full screen overlay) ===== */}
      {showGallery && (
        <GalleryScreen onClose={() => setShowGallery(false)} />
      )}
    </View>
  );
};

const CORNER_SIZE = 20;
const CORNER_BORDER = 1.5;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  viewfinderContainer: {
    flex: 1,
    marginHorizontal: 4,
    overflow: 'hidden',
    borderRadius: 12,
  },
  viewfinder: {
    flex: 1,
    position: 'relative',
  },
  cameraPreview: {
    flex: 1,
    backgroundColor: '#1A1A2E',
    position: 'relative',
  },
  previewGradientBottom: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: '20%',
    backgroundColor: 'rgba(0, 0, 0, 0.15)',
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
  },
  vignetteTop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '25%',
    backgroundColor: 'rgba(0, 0, 0, 0.2)',
  },
  vignetteBottom: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: '25%',
    backgroundColor: 'rgba(0, 0, 0, 0.2)',
  },
  vignetteLeft: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    width: '15%',
    backgroundColor: 'rgba(0, 0, 0, 0.15)',
  },
  vignetteRight: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    right: 0,
    width: '15%',
    backgroundColor: 'rgba(0, 0, 0, 0.15)',
  },
  frameCornerTL: {
    position: 'absolute',
    top: 12,
    left: 12,
    width: CORNER_SIZE,
    height: CORNER_SIZE,
    borderTopWidth: CORNER_BORDER,
    borderLeftWidth: CORNER_BORDER,
    borderColor: 'rgba(255, 255, 255, 0.25)',
  },
  frameCornerTR: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: CORNER_SIZE,
    height: CORNER_SIZE,
    borderTopWidth: CORNER_BORDER,
    borderRightWidth: CORNER_BORDER,
    borderColor: 'rgba(255, 255, 255, 0.25)',
  },
  frameCornerBL: {
    position: 'absolute',
    bottom: 12,
    left: 12,
    width: CORNER_SIZE,
    height: CORNER_SIZE,
    borderBottomWidth: CORNER_BORDER,
    borderLeftWidth: CORNER_BORDER,
    borderColor: 'rgba(255, 255, 255, 0.25)',
  },
  frameCornerBR: {
    position: 'absolute',
    bottom: 12,
    right: 12,
    width: CORNER_SIZE,
    height: CORNER_SIZE,
    borderBottomWidth: CORNER_BORDER,
    borderRightWidth: CORNER_BORDER,
    borderColor: 'rgba(255, 255, 255, 0.25)',
  },
  zoomBadge: {
    position: 'absolute',
    top: 12,
    alignSelf: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 10,
  },
  zoomBadgeText: {
    color: 'rgba(255, 255, 255, 0.6)',
    fontSize: 11,
    fontWeight: '600',
    fontFamily: 'Courier',
  },
  watermark: {
    position: 'absolute',
    bottom: 40,
    alignSelf: 'center',
  },
  watermarkText: {
    color: 'rgba(255, 255, 255, 0.08)',
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 4,
  },
  bottomSection: {
    paddingBottom: Platform.OS === 'ios' ? 34 : 16,
    paddingTop: 4,
    backgroundColor: COLORS.bg,
  },
  shutterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 40,
    paddingVertical: 12,
  },
  flipBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  proToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 6,
  },
  proToggleText: {
    color: COLORS.accent,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.5,
  },
});

export default CameraScreen;
