import { create } from 'zustand';

export type CameraMode = 'photo' | 'video' | 'pro' | 'portrait' | 'night' | 'timelapse';
export type FlashMode = 'off' | 'on' | 'auto' | 'torch';
export type AspectRatio = '4:3' | '16:9' | '1:1';
export type VideoResolution = '2160p' | '1080p' | '720p' | '480p';
export type VideoFps = 24 | 30 | 60 | 120;
export type PictureProfile = 'STD' | 'VIVID' | 'NTRL' | 'CLEAR' | 'DEEP' | 'PORT' | 'LAND' | 'SUNS' | 'NITE' | 'SLOG';
export type PhotoQuality = 'max' | 'high' | 'medium' | 'low';

export interface CapturedImage {
  id: string;
  uri: string;
  timestamp: number;
  mode: CameraMode;
}

interface CameraState {
  // Mode
  mode: CameraMode;
  setMode: (mode: CameraMode) => void;

  // Camera facing
  facing: 'front' | 'back';
  toggleFacing: () => void;

  // Flash
  flash: FlashMode;
  setFlash: (flash: FlashMode) => void;
  cycleFlash: () => void;

  // Aspect ratio
  aspectRatio: AspectRatio;
  cycleAspectRatio: () => void;
  setAspectRatio: (ratio: AspectRatio) => void;

  // Self-timer
  selfTimer: 0 | 3 | 10;
  cycleSelfTimer: () => void;

  // HDR
  hdrEnabled: boolean;
  toggleHdr: () => void;

  // Pro controls
  iso: number;
  setIso: (iso: number) => void;
  shutterSpeed: number;
  setShutterSpeed: (speed: number) => void;
  whiteBalance: number;
  setWhiteBalance: (wb: number) => void;
  focus: number;
  setFocus: (focus: number) => void;
  exposureCompensation: number;
  setExposureCompensation: (ec: number) => void;

  // Zoom
  zoom: number;
  setZoom: (zoom: number) => void;

  // Grid
  showGrid: boolean;
  toggleGrid: () => void;

  // Recording
  isRecording: boolean;
  setIsRecording: (recording: boolean) => void;
  isPaused: boolean;
  setIsPaused: (paused: boolean) => void;
  recordingTime: number;
  setRecordingTime: (time: number) => void;

  // Timelapse
  timelapseInterval: number;
  setTimelapseInterval: (interval: number) => void;
  timelapseDuration: number;
  setTimelapseDuration: (duration: number) => void;
  isTimelapseActive: boolean;
  setIsTimelapseActive: (active: boolean) => void;
  timelapseProgress: number;
  setTimelapseProgress: (progress: number) => void;
  timelapseCaptureCount: number;
  setTimelapseCaptureCount: (count: number) => void;
  timelapseFrameLimit: number | null;   // null = unlimited
  setTimelapseFrameLimit: (limit: number | null) => void;
  timelapsePreset: 'custom' | 'star';
  setTimelapsePreset: (preset: 'custom' | 'star') => void;

  // Burst
  isBurstMode: boolean;
  setIsBurstMode: (burst: boolean) => void;
  burstCount: number;
  setBurstCount: (count: number) => void;

  // Gallery
  capturedImages: CapturedImage[];
  addCapturedImage: (image: CapturedImage) => void;
  clearGallery: () => void;

  // UI toggles
  showHistogram: boolean;
  toggleHistogram: () => void;
  showLevel: boolean;
  toggleLevel: () => void;
  showSettings: boolean;
  setShowSettings: (show: boolean) => void;
  showProPanel: boolean;
  setShowProPanel: (show: boolean) => void;

  // Focus point
  focusPoint: { x: number; y: number } | null;
  setFocusPoint: (point: { x: number; y: number } | null) => void;

  // Active pro control
  activeProControl: string | null;
  setActiveProControl: (control: string | null) => void;

  // AF / AE lock
  afLocked: boolean;
  setAfLocked: (locked: boolean) => void;
  aeLocked: boolean;
  setAeLocked: (locked: boolean) => void;

  // RAW capture
  rawCapture: boolean;
  setRawCapture: (raw: boolean) => void;

  // Picture profile (Sony-style)
  pictureProfile: PictureProfile;
  setPictureProfile: (profile: PictureProfile) => void;

  // Video settings
  videoResolution: VideoResolution;
  setVideoResolution: (res: VideoResolution) => void;
  videoFps: VideoFps;
  setVideoFps: (fps: VideoFps) => void;

  // Photo quality
  photoQuality: PhotoQuality;
  setPhotoQuality: (q: PhotoQuality) => void;

  // Real camera capture callback (set by CameraScreen when CameraView mounts)
  captureCallback: (() => Promise<string | null>) | null;
  setCaptureCallback: (fn: (() => Promise<string | null>) | null) => void;

  // Real video recording callbacks
  startRecordingCallback: (() => void) | null;
  setStartRecordingCallback: (fn: (() => void) | null) => void;
  stopRecordingCallback: (() => void) | null;
  setStopRecordingCallback: (fn: (() => void) | null) => void;
}

const FLASH_CYCLE: FlashMode[] = ['off', 'auto', 'on', 'torch'];
const RATIO_CYCLE: AspectRatio[] = ['4:3', '16:9', '1:1'];

export const useCameraStore = create<CameraState>((set, get) => ({
  // Mode
  mode: 'photo',
  setMode: (mode) => set({ mode }),

  // Camera facing
  facing: 'back',
  toggleFacing: () => set((s) => ({ facing: s.facing === 'back' ? 'front' : 'back' })),

  // Flash
  flash: 'off',
  setFlash: (flash) => set({ flash }),
  cycleFlash: () => {
    const current = get().flash;
    const idx = FLASH_CYCLE.indexOf(current);
    set({ flash: FLASH_CYCLE[(idx + 1) % FLASH_CYCLE.length] });
  },

  // Aspect ratio
  aspectRatio: '4:3',
  cycleAspectRatio: () => {
    const current = get().aspectRatio;
    const idx = RATIO_CYCLE.indexOf(current);
    set({ aspectRatio: RATIO_CYCLE[(idx + 1) % RATIO_CYCLE.length] });
  },
  setAspectRatio: (ratio) => set({ aspectRatio: ratio }),

  // Self-timer
  selfTimer: 0,
  cycleSelfTimer: () => {
    const current = get().selfTimer;
    const next = current === 0 ? 3 : current === 3 ? 10 : 0;
    set({ selfTimer: next as 0 | 3 | 10 });
  },

  // HDR
  hdrEnabled: false,
  toggleHdr: () => set((s) => ({ hdrEnabled: !s.hdrEnabled })),

  iso: 400,
  setIso: (iso) => set({ iso }),
  shutterSpeed: 125,
  setShutterSpeed: (speed) => set({ shutterSpeed: speed }),
  whiteBalance: 5500,
  setWhiteBalance: (wb) => set({ whiteBalance: wb }),
  focus: 50,
  setFocus: (focus) => set({ focus }),
  exposureCompensation: 0,
  setExposureCompensation: (ec) => set({ exposureCompensation: ec }),

  // Zoom
  zoom: 0,
  setZoom: (zoom) => set({ zoom }),

  // Grid
  showGrid: false,
  toggleGrid: () => set((s) => ({ showGrid: !s.showGrid })),

  // Recording
  isRecording: false,
  setIsRecording: (recording) => set({ isRecording: recording }),
  isPaused: false,
  setIsPaused: (paused) => set({ isPaused: paused }),
  recordingTime: 0,
  setRecordingTime: (time) => set({ recordingTime: time }),

  // Timelapse
  timelapseInterval: 3,
  setTimelapseInterval: (interval) => set({ timelapseInterval: interval }),
  timelapseDuration: 60,
  setTimelapseDuration: (duration) => set({ timelapseDuration: duration }),
  isTimelapseActive: false,
  setIsTimelapseActive: (active) => set({ isTimelapseActive: active }),
  timelapseProgress: 0,
  setTimelapseProgress: (progress) => set({ timelapseProgress: progress }),
  timelapseCaptureCount: 0,
  setTimelapseCaptureCount: (count) => set({ timelapseCaptureCount: count }),
  timelapseFrameLimit: null,
  setTimelapseFrameLimit: (limit) => set({ timelapseFrameLimit: limit }),
  timelapsePreset: 'custom',
  setTimelapsePreset: (preset) => set({ timelapsePreset: preset }),

  // Burst
  isBurstMode: false,
  setIsBurstMode: (burst) => set({ isBurstMode: burst }),
  burstCount: 0,
  setBurstCount: (count) => set({ burstCount: count }),

  // Gallery
  capturedImages: [],
  addCapturedImage: (image) =>
    set((s) => ({ capturedImages: [image, ...s.capturedImages] })),
  clearGallery: () => set({ capturedImages: [] }),

  // UI toggles
  showHistogram: false,
  toggleHistogram: () => set((s) => ({ showHistogram: !s.showHistogram })),
  showLevel: false,
  toggleLevel: () => set((s) => ({ showLevel: !s.showLevel })),
  showSettings: false,
  setShowSettings: (show) => set({ showSettings: show }),
  showProPanel: false,
  setShowProPanel: (show) => set({ showProPanel: show }),

  // Focus point
  focusPoint: null,
  setFocusPoint: (point) => set({ focusPoint: point }),

  // Active pro control
  activeProControl: null,
  setActiveProControl: (control) => set({ activeProControl: control }),

  // AF / AE lock
  afLocked: false,
  setAfLocked: (locked) => set({ afLocked: locked }),
  aeLocked: false,
  setAeLocked: (locked) => set({ aeLocked: locked }),

  // RAW capture
  rawCapture: false,
  setRawCapture: (raw) => set({ rawCapture: raw }),

  // Picture profile
  pictureProfile: 'STD',
  setPictureProfile: (profile) => set({ pictureProfile: profile }),

  // Video settings
  videoResolution: '1080p',
  setVideoResolution: (res) => set({ videoResolution: res }),
  videoFps: 30,
  setVideoFps: (fps) => set({ videoFps: fps }),

  // Photo quality
  photoQuality: 'max',
  setPhotoQuality: (q) => set({ photoQuality: q }),

  // Real camera capture callback
  captureCallback: null,
  setCaptureCallback: (fn) => set({ captureCallback: fn }),

  // Real video recording callbacks
  startRecordingCallback: null,
  setStartRecordingCallback: (fn) => set({ startRecordingCallback: fn }),
  stopRecordingCallback: null,
  setStopRecordingCallback: (fn) => set({ stopRecordingCallback: fn }),
}));
