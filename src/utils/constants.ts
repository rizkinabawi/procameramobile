import { Dimensions } from 'react-native';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

export const LAYOUT = {
  SCREEN_WIDTH,
  SCREEN_HEIGHT,
  TOP_BAR_HEIGHT: 56,
  BOTTOM_BAR_HEIGHT: 200,
  MODE_SELECTOR_HEIGHT: 44,
  SHUTTER_SIZE: 72,
  SHUTTER_RING_SIZE: 84,
  THUMBNAIL_SIZE: 48,
  PRO_PANEL_HEIGHT: 280,
} as const;

export const COLORS = {
  // Backgrounds
  bg: '#0A0A0A',
  bgSecondary: '#141414',
  bgTertiary: '#1E1E1E',
  bgPanel: 'rgba(20, 20, 20, 0.85)',
  bgGlass: 'rgba(30, 30, 30, 0.6)',

  // Accent (Sony orange)
  accent: '#E8740E',
  accentLight: '#FF9A3E',
  accentDim: 'rgba(232, 116, 14, 0.3)',
  accentGlow: 'rgba(232, 116, 14, 0.15)',

  // Red (recording)
  red: '#FF3B30',
  redDim: 'rgba(255, 59, 48, 0.3)',
  redGlow: 'rgba(255, 59, 48, 0.15)',

  // Text
  textPrimary: '#FFFFFF',
  textSecondary: '#8A8A8A',
  textTertiary: '#555555',
  textAccent: '#E8740E',

  // UI
  white: '#FFFFFF',
  black: '#000000',
  gray100: '#F5F5F5',
  gray200: '#E0E0E0',
  gray300: '#BDBDBD',
  gray400: '#9E9E9E',
  gray500: '#757575',
  gray600: '#616161',
  gray700: '#424242',
  gray800: '#303030',
  gray900: '#1A1A1A',

  // Grid
  gridLine: 'rgba(255, 255, 255, 0.2)',

  // Focus
  focusRing: '#E8740E',

  // Histogram
  histoRed: 'rgba(255, 80, 80, 0.6)',
  histoGreen: 'rgba(80, 255, 80, 0.6)',
  histoBlue: 'rgba(80, 80, 255, 0.6)',

  // Level indicator
  levelGreen: '#34C759',
  levelRed: '#FF3B30',
} as const;

export const FONTS = {
  light: 'System',
  regular: 'System',
  medium: 'System',
  bold: 'System',
  mono: 'Courier',
} as const;

export const PRO_CONTROLS = {
  ISO: {
    min: 100,
    max: 6400,
    steps: [100, 200, 400, 800, 1600, 3200, 6400],
    label: 'ISO',
    unit: '',
  },
  SHUTTER_SPEED: {
    min: 1,
    max: 8000,
    steps: [1, 2, 4, 8, 15, 30, 60, 125, 250, 500, 1000, 2000, 4000, 8000],
    label: 'SHUTTER',
    unit: '',
    format: (v: number) => v <= 1 ? '1s' : `1/${v}`,
  },
  WHITE_BALANCE: {
    min: 2000,
    max: 8000,
    steps: [2000, 2500, 3000, 3500, 4000, 4500, 5000, 5500, 6000, 6500, 7000, 7500, 8000],
    label: 'WB',
    unit: 'K',
  },
  FOCUS: {
    min: 0,
    max: 100,
    label: 'MF',
    unit: '',
  },
  EXPOSURE: {
    min: -2,
    max: 2,
    steps: [-2, -1.5, -1, -0.5, 0, 0.5, 1, 1.5, 2],
    label: 'EV',
    unit: '',
    format: (v: number) => v > 0 ? `+${v}` : `${v}`,
  },
} as const;

export const TIMELAPSE_INTERVALS = [1, 3, 5, 10] as const;

export const CAMERA_MODES = [
  { id: 'photo' as const, label: 'PHOTO', icon: 'camera' },
  { id: 'video' as const, label: 'VIDEO', icon: 'videocam' },
  { id: 'pro' as const, label: 'PRO', icon: 'settings' },
  { id: 'portrait' as const, label: 'PORTRAIT', icon: 'person' },
  { id: 'night' as const, label: 'NIGHT', icon: 'moon' },
  { id: 'timelapse' as const, label: 'TIMELAPSE', icon: 'time' },
] as const;

export const ANIMATION = {
  SPRING_CONFIG: {
    damping: 15,
    stiffness: 150,
    mass: 0.8,
  },
  SPRING_SNAPPY: {
    damping: 20,
    stiffness: 300,
    mass: 0.5,
  },
  SPRING_GENTLE: {
    damping: 12,
    stiffness: 100,
    mass: 1,
  },
  DURATION_FAST: 150,
  DURATION_NORMAL: 250,
  DURATION_SLOW: 400,
} as const;
