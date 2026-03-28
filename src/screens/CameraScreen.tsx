import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View, StyleSheet, TouchableWithoutFeedback, Platform,
  Text, Pressable, TouchableOpacity, Dimensions,
} from 'react-native';
import Animated, {
  useSharedValue, useAnimatedStyle, withTiming,
  withSequence, withRepeat, Easing, FadeIn, FadeOut,
} from 'react-native-reanimated';
import { CameraView, useCameraPermissions, CameraType, FlashMode as ExpoFlash } from 'expo-camera';
import type { VideoQuality as VideoQualityType, CameraRatio } from 'expo-camera';
import * as MediaLibrary from 'expo-media-library';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS, LAYOUT } from '../utils/constants';
import { useCameraStore } from '../store/useCameraStore';
import { PICTURE_PROFILES } from '../components/SettingsPanel';
import { formatTime, generateId } from '../utils/helpers';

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
import ZoomWheel from '../components/ZoomWheel';
import { useTimelapse } from '../hooks/useTimelapse';
import ProfileStrip from '../components/ProfileStrip';
import ProControls from '../components/ProControls';
import TimelapseControls from '../components/TimelapseControls';
import SettingsPanel from '../components/SettingsPanel';
import GalleryScreen from './GalleryScreen';

const { width: SW, height: SH } = Dimensions.get('window');

// ── Save to ProCameraSony album ───────────────────────────────
async function saveToAlbum(uri: string): Promise<void> {
  try {
    const asset = await MediaLibrary.createAssetAsync(uri);
    const album = await MediaLibrary.getAlbumAsync('ProCameraSony');
    if (album) await MediaLibrary.addAssetsToAlbumAsync([asset], album, false);
    else await MediaLibrary.createAlbumAsync('ProCameraSony', asset, false);
  } catch (e) { console.warn('saveToAlbum:', e); }
}

// ── Recording timer ───────────────────────────────────────────
const RecordingIndicator: React.FC = () => {
  const isRecording = useCameraStore((s) => s.isRecording);
  const recordingTime = useCameraStore((s) => s.recordingTime);
  const setRecordingTime = useCameraStore((s) => s.setRecordingTime);
  const mode = useCameraStore((s) => s.mode);
  const dot = useSharedValue(1);
  const timerRef = useRef<any>(null);

  useEffect(() => {
    if (isRecording && mode === 'video') {
      setRecordingTime(0);
      timerRef.current = setInterval(() => {
        useCameraStore.getState().setRecordingTime(useCameraStore.getState().recordingTime + 1);
      }, 1000);
      dot.value = withRepeat(withSequence(withTiming(0.2, { duration: 600 }), withTiming(1, { duration: 600 })), -1, true);
    } else {
      if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
      dot.value = 1;
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [isRecording, mode]);

  const dotStyle = useAnimatedStyle(() => ({ opacity: dot.value }));
  if (!isRecording || mode !== 'video') return null;

  return (
    <View style={ri.container}>
      <Animated.View style={[ri.dot, dotStyle]} />
      <Text style={ri.time}>{formatTime(recordingTime)}</Text>
    </View>
  );
};
const ri = StyleSheet.create({
  container: { position: 'absolute', top: 10, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.6)', paddingHorizontal: 12, paddingVertical: 5, borderRadius: 16, gap: 7, zIndex: 15 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: COLORS.red },
  time: { color: '#fff', fontSize: 15, fontWeight: '600', fontFamily: 'Courier', letterSpacing: 1 },
});

// ── Viewfinder badge row ──────────────────────────────────────
const ViewfinderBadges: React.FC<{ afLocked: boolean; aeLocked: boolean; rawCapture: boolean; hdrEnabled: boolean; selfTimer: number }> = ({ afLocked, aeLocked, rawCapture, hdrEnabled, selfTimer }) => {
  const badges: { label: string; color: string }[] = [];
  if (afLocked) badges.push({ label: 'AFL', color: '#FFD60A' });
  if (aeLocked) badges.push({ label: 'AEL', color: '#FFD60A' });
  if (rawCapture) badges.push({ label: 'RAW', color: COLORS.accent });
  if (hdrEnabled) badges.push({ label: 'HDR', color: '#4FC3F7' });
  if (selfTimer > 0) badges.push({ label: `${selfTimer}s`, color: '#A78BFA' });
  if (badges.length === 0) return null;
  return (
    <View style={{ position: 'absolute', top: 10, left: 10, flexDirection: 'row', gap: 5, zIndex: 12 }}>
      {badges.map(b => (
        <View key={b.label} style={{ backgroundColor: 'rgba(0,0,0,0.55)', borderWidth: 1, borderColor: b.color, borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 }}>
          <Text style={{ color: b.color, fontSize: 10, fontWeight: '800', letterSpacing: 1 }}>{b.label}</Text>
        </View>
      ))}
    </View>
  );
};

// ── Countdown overlay ─────────────────────────────────────────
const CountdownOverlay: React.FC<{ count: number }> = ({ count }) => (
  <Animated.View entering={FadeIn} exiting={FadeOut} style={{ ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', zIndex: 50 }}>
    <View style={{ width: 110, height: 110, borderRadius: 55, backgroundColor: 'rgba(0,0,0,0.7)', alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: COLORS.accent }}>
      <Text style={{ color: '#fff', fontSize: 64, fontWeight: '700', fontFamily: 'Courier' }}>{count}</Text>
    </View>
  </Animated.View>
);

// ── Pro EXIF info bar ─────────────────────────────────────────
const ExposureInfo: React.FC = () => {
  const mode = useCameraStore((s) => s.mode);
  const iso = useCameraStore((s) => s.iso);
  const shutterSpeed = useCameraStore((s) => s.shutterSpeed);
  const whiteBalance = useCameraStore((s) => s.whiteBalance);
  const exposureCompensation = useCameraStore((s) => s.exposureCompensation);
  if (mode !== 'pro') return null;
  const items = [
    { label: 'ISO', value: String(iso) },
    { label: 'SS', value: shutterSpeed <= 1 ? '1s' : `1/${shutterSpeed}` },
    { label: 'WB', value: `${whiteBalance}K` },
    { label: 'EV', value: exposureCompensation > 0 ? `+${exposureCompensation}` : String(exposureCompensation) },
  ];
  return (
    <View style={{ position: 'absolute', bottom: 6, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.65)', paddingHorizontal: 14, paddingVertical: 5, borderRadius: 10, gap: 14, zIndex: 10 }}>
      {items.map((item, i) => (
        <React.Fragment key={item.label}>
          {i > 0 && <View style={{ width: 1, height: 16, backgroundColor: 'rgba(255,255,255,0.12)' }} />}
          <View style={{ alignItems: 'center' }}>
            <Text style={{ color: COLORS.textTertiary, fontSize: 8, fontWeight: '700', letterSpacing: 1 }}>{item.label}</Text>
            <Text style={{ color: COLORS.accent, fontSize: 12, fontWeight: '600', fontFamily: 'Courier' }}>{item.value}</Text>
          </View>
        </React.Fragment>
      ))}
    </View>
  );
};

// ── Permission screen ─────────────────────────────────────────
const PermissionScreen: React.FC<{ onRequest: () => void }> = ({ onRequest }) => (
  <View style={{ flex: 1, backgroundColor: COLORS.bg, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 16 }}>
    <Ionicons name="camera-outline" size={64} color={COLORS.accent} />
    <Text style={{ color: '#fff', fontSize: 22, fontWeight: '700', textAlign: 'center' }}>Camera Access Required</Text>
    <Text style={{ color: COLORS.textSecondary, fontSize: 15, textAlign: 'center', lineHeight: 22 }}>This app needs camera access to function.</Text>
    <Pressable style={{ marginTop: 8, backgroundColor: COLORS.accent, paddingHorizontal: 32, paddingVertical: 14, borderRadius: 30 }} onPress={onRequest}>
      <Text style={{ color: COLORS.bg, fontWeight: '700', fontSize: 15 }}>Grant Permission</Text>
    </Pressable>
  </View>
);

// ── QuickBar — contextual buttons per camera mode ─────────────
const QuickBar: React.FC = () => {
  const mode          = useCameraStore((s) => s.mode);
  const afLocked      = useCameraStore((s) => s.afLocked);
  const setAfLocked   = useCameraStore((s) => s.setAfLocked);
  const aeLocked      = useCameraStore((s) => s.aeLocked);
  const setAeLocked   = useCameraStore((s) => s.setAeLocked);
  const rawCapture    = useCameraStore((s) => s.rawCapture);
  const setRawCapture = useCameraStore((s) => s.setRawCapture);
  const hdrEnabled    = useCameraStore((s) => s.hdrEnabled);
  const toggleHdr     = useCameraStore((s) => s.toggleHdr);
  const selfTimer     = useCameraStore((s) => s.selfTimer);
  const cycleSelfTimer= useCameraStore((s) => s.cycleSelfTimer);
  const aspectRatio   = useCameraStore((s) => s.aspectRatio);
  const cycleAspectRatio = useCameraStore((s) => s.cycleAspectRatio);
  const isBurstMode   = useCameraStore((s) => s.isBurstMode);
  const setIsBurstMode= useCameraStore((s) => s.setIsBurstMode);

  const qBtn = (active: boolean, label: string, onPress: () => void, activeColor?: string) => {
    const color = activeColor ?? COLORS.accent;
    return (
      <TouchableOpacity key={label} onPress={onPress} style={[qb.btn, active && { backgroundColor: color + '22', borderColor: color }]} activeOpacity={0.7}>
        <Text style={[qb.btnText, active && { color }]}>{label}</Text>
      </TouchableOpacity>
    );
  };

  // Photo / Pro: full control set. Video and timelapse have minimal controls.
  const isPhotoLike = mode !== 'video' && mode !== 'timelapse';
  const isVideoMode = mode === 'video';

  return (
    <View style={qb.container}>
      {/* AFL: photo modes only (video autofocus is always continuous) */}
      {isPhotoLike && qBtn(afLocked, 'AFL', () => setAfLocked(!afLocked), '#FFD60A')}

      {/* AEL: photo + video (always useful) */}
      {(isPhotoLike || isVideoMode) && qBtn(aeLocked, 'AEL', () => setAeLocked(!aeLocked), '#FFD60A')}

      {/* RAW: photo only (video doesn't record raw) */}
      {isPhotoLike && qBtn(rawCapture, 'RAW', () => setRawCapture(!rawCapture))}

      {/* HDR: photo only */}
      {isPhotoLike && qBtn(hdrEnabled, 'HDR', toggleHdr, '#4FC3F7')}

      {/* BURST: photo only (not video, not timelapse) */}
      {isPhotoLike && qBtn(isBurstMode, 'BURST', () => setIsBurstMode(!isBurstMode), '#FF6B6B')}

      {/* TIMER: photo only (video/timelapse use their own timing) */}
      {isPhotoLike && qBtn(selfTimer > 0, selfTimer === 0 ? 'TIMER' : `${selfTimer}s`, cycleSelfTimer, '#A78BFA')}

      {/* Aspect ratio: always shown */}
      {qBtn(false, aspectRatio, cycleAspectRatio)}
    </View>
  );
};
const qb = StyleSheet.create({
  container: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    flexWrap: 'wrap', gap: 5, paddingHorizontal: 10, paddingVertical: 6,
    backgroundColor: '#0A0A0A',
    borderBottomWidth: 0.5, borderBottomColor: 'rgba(255,255,255,0.07)',
  },
  btn: {
    paddingHorizontal: 9, paddingVertical: 3, borderRadius: 20,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.13)',
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  btnText: { color: COLORS.textSecondary, fontSize: 10, fontWeight: '700', letterSpacing: 0.8 },
});


// ── Main Camera Screen ────────────────────────────────────────
const CameraScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const mode              = useCameraStore((s) => s.mode);
  const showGrid          = useCameraStore((s) => s.showGrid);
  const focusPoint        = useCameraStore((s) => s.focusPoint);
  const setFocusPoint     = useCameraStore((s) => s.setFocusPoint);
  const toggleFacing      = useCameraStore((s) => s.toggleFacing);
  const facing            = useCameraStore((s) => s.facing);
  const flash             = useCameraStore((s) => s.flash);
  const zoom              = useCameraStore((s) => s.zoom);
  const showProPanel      = useCameraStore((s) => s.showProPanel);
  const setShowProPanel   = useCameraStore((s) => s.setShowProPanel);
  const showSettings      = useCameraStore((s) => s.showSettings);
  const setShowSettings   = useCameraStore((s) => s.setShowSettings);
  const addCapturedImage  = useCameraStore((s) => s.addCapturedImage);
  const setCaptureCallback    = useCameraStore((s) => s.setCaptureCallback);
  const setStartRecordingCallback = useCameraStore((s) => s.setStartRecordingCallback);
  const setStopRecordingCallback  = useCameraStore((s) => s.setStopRecordingCallback);
  const setIsRecording    = useCameraStore((s) => s.setIsRecording);
  const exposureCompensation = useCameraStore((s) => s.exposureCompensation);

  const pictureProfile   = useCameraStore((s) => s.pictureProfile);
  const photoQuality     = useCameraStore((s) => s.photoQuality);
  const videoResolution  = useCameraStore((s) => s.videoResolution);
  const aspectRatio      = useCameraStore((s) => s.aspectRatio);
  const afLocked         = useCameraStore((s) => s.afLocked);
  const aeLocked         = useCameraStore((s) => s.aeLocked);
  const rawCapture       = useCameraStore((s) => s.rawCapture);
  const hdrEnabled       = useCameraStore((s) => s.hdrEnabled);
  const selfTimer        = useCameraStore((s) => s.selfTimer);
  const isBurstMode      = useCameraStore((s) => s.isBurstMode);
  const setBurstCount    = useCameraStore((s) => s.setBurstCount);

  // ── Timelapse: single loop mounted here ──────────────────────
  useTimelapse(); // hook owns the interval, reads captureCallback from store

  const [showGallery, setShowGallery] = useState(false);
  const [showFocusRing, setShowFocusRing] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const focusTimerRef = useRef<any>(null);
  const countdownRef = useRef<any>(null);

  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  const [mediaPermission, requestMediaPermission] = MediaLibrary.usePermissions();
  const cameraRef = useRef<CameraView>(null);

  // ── Derived values ──────────────────────────────────────────
  const isAndroid = Platform.OS === 'android';
  const androidApi = typeof Platform.Version === 'number' ? Platform.Version : parseInt(Platform.Version as string, 10);
  const hasCamera2Full = isAndroid && androidApi >= 28;

  const photoQualityMap: Record<string, number> = { max: 1.0, high: 0.92, medium: 0.75, low: 0.5 };
  const captureQuality = photoQualityMap[photoQuality] ?? 0.92;

  // videoQuality goes on CameraView prop (NOT recordAsync in expo-camera v55)
  const cameraVideoQuality = videoResolution as VideoQualityType;

  const profileDef = PICTURE_PROFILES.find(p => p.id === pictureProfile);
  const profileTint = profileDef?.tint ?? null;

  // EV overlay
  const evBrightness = !aeLocked && Math.abs(exposureCompensation) > 0
    ? `rgba(${exposureCompensation > 0 ? '255,255,255' : '0,0,0'}, ${Math.abs(exposureCompensation) * 0.12})`
    : null;

  // Aspect ratio crop mask: show black bars inside the viewfinder to indicate capture area
  // The camera feed always fills the full flex area; bars show what gets captured
  // aspectRatio '4:3' in portrait = capture is 3:4 (width:height), so we need to show a 3:4 window
  // bars = (viewfinder_height - viewfinder_width * ratioH/ratioW) / 2, but we avoid layout changes
  // Instead: we pass `ratio` to CameraView and let the camera handle it natively.
  // The visual indicator is done via the frame corner positions.

  // ── Real photo capture ──────────────────────────────────────
  useEffect(() => {
    const capture = async (): Promise<string | null> => {
      if (!cameraRef.current) return null;
      try {
        const photo = await cameraRef.current.takePictureAsync({
          quality: rawCapture ? 1.0 : captureQuality,
          skipProcessing: false,
          exif: true,
        });
        if (!photo?.uri) return null;
        if (mediaPermission?.granted) await saveToAlbum(photo.uri);
        addCapturedImage({ id: generateId(), uri: photo.uri, timestamp: Date.now(), mode });
        return photo.uri;
      } catch (e) {
        console.warn('takePictureAsync:', e);
        return null;
      }
    };

    // captureCallback = single clean shot (+ optional timer)
    // ALL burst logic is in ShutterButton to avoid double-capturing
    const captureWithTimer = async (): Promise<string | null> => {
      if (selfTimer === 0) return capture();
      return new Promise((resolve) => {
        let remaining = selfTimer;
        setCountdown(remaining);
        countdownRef.current = setInterval(() => {
          remaining -= 1;
          if (remaining <= 0) {
            clearInterval(countdownRef.current);
            setCountdown(null);
            capture().then(resolve);
          } else {
            setCountdown(remaining);
          }
        }, 1000);
      });
    };

    setCaptureCallback(captureWithTimer);
    return () => {
      setCaptureCallback(null);
      if (countdownRef.current) clearInterval(countdownRef.current);
    };
  }, [mediaPermission?.granted, captureQuality, rawCapture, selfTimer, mode]);


  // ── Real video recording ────────────────────────────────────
  useEffect(() => {
    const startRecording = () => {
      if (!cameraRef.current) return;
      setIsRecording(true);
      cameraRef.current
        .recordAsync({}) // videoQuality is on CameraView prop, not recordAsync, in expo-camera v55
        .then(async (video) => {
          if (video?.uri) {
            if (mediaPermission?.granted) await saveToAlbum(video.uri);
            addCapturedImage({ id: generateId(), uri: video.uri, timestamp: Date.now(), mode: 'video' });
          }
          setIsRecording(false);
        })
        .catch((e) => { console.warn('recordAsync:', e); setIsRecording(false); });
    };
    const stopRecording = () => cameraRef.current?.stopRecording();

    setStartRecordingCallback(startRecording);
    setStopRecordingCallback(stopRecording);
    return () => { setStartRecordingCallback(null); setStopRecordingCallback(null); };
  }, [mediaPermission?.granted, videoResolution]);

  // Request media permission
  useEffect(() => {
    if (!mediaPermission?.granted && mediaPermission?.canAskAgain) requestMediaPermission();
  }, []);

  // ── Tap to focus (AF Lock aware) ────────────────────────────
  const handleViewfinderTap = useCallback((event: any) => {
    if (afLocked) return; // don't re-focus when AFL
    const { locationX, locationY } = event.nativeEvent;
    setFocusPoint({ x: locationX, y: locationY });
    setShowFocusRing(true);
    if (focusTimerRef.current) clearTimeout(focusTimerRef.current);
    focusTimerRef.current = setTimeout(() => { setShowFocusRing(false); setFocusPoint(null); }, 2500);
  }, [afLocked, setFocusPoint]);

  // ── Long press → AFL ────────────────────────────────────────
  const handleLongPress = useCallback((event: any) => {
    if (afLocked) {
      useCameraStore.getState().setAfLocked(false);
    } else {
      const { locationX, locationY } = event.nativeEvent;
      setFocusPoint({ x: locationX, y: locationY });
      setShowFocusRing(true);
      useCameraStore.getState().setAfLocked(true);
      if (focusTimerRef.current) clearTimeout(focusTimerRef.current);
    }
  }, [afLocked, setFocusPoint]);

  // Flash mapping: expo-camera v55 'torch' is not a FlashMode, uses enableTorch prop instead
  const isTorch = flash === 'torch';
  const expoFlash = (isTorch ? 'off' : flash) as ExpoFlash;
  const cameraViewMode = mode === 'video' ? 'video' : 'picture';
  const cameraRatio = isAndroid ? (aspectRatio as CameraRatio) : undefined;
  // AFL → autofocus='on' (lock once), normal → autofocus='off' (continuous)
  const autofocusMode = afLocked ? 'on' : 'off';

  if (!cameraPermission) return <View style={s.container}><StatusBar style="light" translucent /></View>;
  if (!cameraPermission.granted) return (
    <View style={s.container}>
      <StatusBar style="light" translucent />
      <PermissionScreen onRequest={requestCameraPermission} />
    </View>
  );

  return (
    <View style={s.container}>
      <StatusBar style="light" translucent />
      <TopBar />
      <QuickBar />

      {/* ===== Viewfinder ===== */}
      <View style={s.viewfinderOuter}>
        {/* Container fills the flex area - no fixed height to avoid overflow */}
        <View style={s.viewfinderContainer}>
          <TouchableWithoutFeedback onPress={handleViewfinderTap} onLongPress={handleLongPress} delayLongPress={600}>
            <View style={s.viewfinder}>

              {/* Real camera - videoQuality and autofocus are CameraView props in expo-camera v55 */}
              <CameraView
                ref={cameraRef}
                style={StyleSheet.absoluteFill}
                facing={facing as CameraType}
                flash={expoFlash}
                zoom={zoom}
                mode={cameraViewMode}
                enableTorch={isTorch}
                ratio={cameraRatio}
                videoQuality={cameraVideoQuality}
                autofocus={autofocusMode as any}
              />

              {/* Overlays */}
              {evBrightness && <View style={[StyleSheet.absoluteFill, { backgroundColor: evBrightness }]} pointerEvents="none" />}
              {profileTint && <View style={[StyleSheet.absoluteFill, { backgroundColor: profileTint }]} pointerEvents="none" />}

              {/* AFL lock tint */}
              {afLocked && <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(255,220,10,0.05)' }]} pointerEvents="none" />}

              {/* Frame corners */}
              <View style={s.cornerTL} pointerEvents="none" />
              <View style={s.cornerTR} pointerEvents="none" />
              <View style={s.cornerBL} pointerEvents="none" />
              <View style={s.cornerBR} pointerEvents="none" />

              {/* Zoom badge */}
              <View style={s.zoomBadge} pointerEvents="none">
                <Text style={s.zoomBadgeText}>{(1 + zoom * 9).toFixed(1)}×</Text>
              </View>

              {/* Feature badges (AFL, AEL, RAW, HDR, Timer) */}
              <ViewfinderBadges afLocked={afLocked} aeLocked={aeLocked} rawCapture={rawCapture} hdrEnabled={hdrEnabled} selfTimer={selfTimer} />

              {/* AF Lock label when locked */}
              {afLocked && (
                <View style={s.aflLabel} pointerEvents="none">
                  <Text style={s.aflLabelText}>LONG PRESS TO UNLOCK</Text>
                </View>
              )}

              {/* Grid / Focus */}
              <GridOverlay visible={showGrid} />
              {focusPoint && <FocusRing x={focusPoint.x} y={focusPoint.y} visible={showFocusRing} />}
              <Histogram />
              <LevelIndicator />
              <BurstCounter />
              <RecordingIndicator />
              <ExposureInfo />

              {/* Countdown overlay */}
              {countdown !== null && <CountdownOverlay count={countdown} />}

              {/* Pro panel anchored to viewfinder bottom */}
              {mode === 'pro' && showProPanel && (
                <View style={s.proPanelAnchor}>
                  <ProControls />
                </View>
              )}
            </View>
          </TouchableWithoutFeedback>
        </View>
      </View>

      {/* ===== Bottom controls ===== */}
      <View style={[s.bottomSection, { paddingBottom: insets.bottom + 8 }]}>
        <TimelapseControls />
        <ZoomWheel />
        <ProfileStrip />
        <ModeSelector />

        {/* Camera2 status + profile in Pro mode */}
        {mode === 'pro' && !showProPanel && (
          <View style={s.statusBar}>
            <View style={[s.statusDot, { backgroundColor: hasCamera2Full ? '#34C759' : '#FFB74D' }]} />
            <Text style={s.statusText}>{hasCamera2Full ? 'Camera2 FULL' : 'Camera2 LIMITED'} · {pictureProfile}</Text>
          </View>
        )}

        <View style={s.shutterRow}>
          <GalleryThumbnail onPress={() => setShowGallery(true)} />
          <ShutterButton />
          <Pressable style={s.flipBtn} onPress={toggleFacing}>
            <Ionicons name="camera-reverse-outline" size={26} color={COLORS.textSecondary} />
          </Pressable>
        </View>

        {mode === 'pro' && (
          <Pressable style={s.proToggle} onPress={() => setShowProPanel(!showProPanel)}>
            <Ionicons name={showProPanel ? 'chevron-down' : 'chevron-up'} size={16} color={COLORS.accent} />
            <Text style={s.proToggleText}>{showProPanel ? 'HIDE PRO CONTROLS' : 'SHOW PRO CONTROLS'}</Text>
          </Pressable>
        )}
      </View>

      {showSettings && <SettingsPanel onClose={() => setShowSettings(false)} />}
      {showGallery && <GalleryScreen onClose={() => setShowGallery(false)} />}
    </View>
  );
};

const CORNER = 18;
const CB = 2;

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  viewfinderOuter: { flex: 1, backgroundColor: '#000' },
  viewfinderContainer: { flex: 1, width: '100%', overflow: 'hidden' },
  viewfinder: { flex: 1, position: 'relative', backgroundColor: '#000' },

  cornerTL: { position: 'absolute', top: 10, left: 10, width: CORNER, height: CORNER, borderTopWidth: CB, borderLeftWidth: CB, borderColor: 'rgba(255,255,255,0.6)' },
  cornerTR: { position: 'absolute', top: 10, right: 10, width: CORNER, height: CORNER, borderTopWidth: CB, borderRightWidth: CB, borderColor: 'rgba(255,255,255,0.6)' },
  cornerBL: { position: 'absolute', bottom: 10, left: 10, width: CORNER, height: CORNER, borderBottomWidth: CB, borderLeftWidth: CB, borderColor: 'rgba(255,255,255,0.6)' },
  cornerBR: { position: 'absolute', bottom: 10, right: 10, width: CORNER, height: CORNER, borderBottomWidth: CB, borderRightWidth: CB, borderColor: 'rgba(255,255,255,0.6)' },
  zoomBadge: { position: 'absolute', top: 10, alignSelf: 'center', backgroundColor: 'rgba(0,0,0,0.45)', paddingHorizontal: 9, paddingVertical: 2, borderRadius: 8 },
  zoomBadgeText: { color: 'rgba(255,255,255,0.9)', fontSize: 11, fontWeight: '600', fontFamily: 'Courier' },
  aflLabel: { position: 'absolute', bottom: 36, alignSelf: 'center', backgroundColor: 'rgba(0,0,0,0.5)', paddingHorizontal: 10, paddingVertical: 3, borderRadius: 6 },
  aflLabelText: { color: '#FFD60A', fontSize: 9, fontWeight: '700', letterSpacing: 1 },
  proPanelAnchor: { position: 'absolute', bottom: 0, left: 0, right: 0 },
  bottomSection: { backgroundColor: '#000', paddingTop: 2 },
  statusBar: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 20, paddingVertical: 3 },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusText: { color: COLORS.textTertiary, fontSize: 10 },
  shutterRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 40, paddingVertical: 10 },
  flipBtn: { width: 48, height: 48, borderRadius: 24, backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center' },
  proToggle: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, paddingVertical: 5 },
  proToggleText: { color: COLORS.accent, fontSize: 10, fontWeight: '700', letterSpacing: 1.5 },
});

export default CameraScreen;
