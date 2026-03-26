import { create } from 'zustand';

export type CameraMode = 'photo' | 'video' | 'pro' | 'portrait' | 'night' | 'timelapse';
export type FlashMode = 'off' | 'on' | 'auto';
export type AspectRatio = '4:3' | '16:9' | '1:1';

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
}

const FLASH_CYCLE: FlashMode[] = ['off', 'auto', 'on'];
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

  // Pro controls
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
}));
