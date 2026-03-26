/**
 * Generate a unique ID for captured images
 */
export const generateId = (): string => {
  return `img_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};

/**
 * Format recording time as MM:SS
 */
export const formatTime = (seconds: number): string => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
};

/**
 * Format recording time as HH:MM:SS
 */
export const formatTimeLong = (seconds: number): string => {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
};

/**
 * Format shutter speed display value
 */
export const formatShutterSpeed = (value: number): string => {
  if (value <= 1) return '1s';
  return `1/${value}`;
};

/**
 * Format exposure compensation
 */
export const formatExposure = (value: number): string => {
  if (value > 0) return `+${value.toFixed(1)}`;
  if (value < 0) return value.toFixed(1);
  return '0';
};

/**
 * Clamp a value between min and max
 */
export const clamp = (value: number, min: number, max: number): number => {
  'worklet';
  return Math.min(Math.max(value, min), max);
};

/**
 * Linear interpolation
 */
export const lerp = (start: number, end: number, t: number): number => {
  'worklet';
  return start + (end - start) * t;
};

/**
 * Map a value from one range to another
 */
export const mapRange = (
  value: number,
  inMin: number,
  inMax: number,
  outMin: number,
  outMax: number
): number => {
  'worklet';
  return ((value - inMin) * (outMax - outMin)) / (inMax - inMin) + outMin;
};

/**
 * Get white balance color tint for simulation
 */
export const getWhiteBalanceTint = (kelvin: number): string => {
  if (kelvin < 3000) return 'rgba(255, 147, 41, 0.15)';
  if (kelvin < 4000) return 'rgba(255, 180, 80, 0.08)';
  if (kelvin < 5000) return 'rgba(255, 220, 180, 0.04)';
  if (kelvin < 6000) return 'rgba(255, 255, 255, 0)';
  if (kelvin < 7000) return 'rgba(180, 200, 255, 0.06)';
  return 'rgba(140, 170, 255, 0.12)';
};

/**
 * Get simulated ISO brightness overlay opacity
 */
export const getIsoBrightness = (iso: number): number => {
  const normalized = (iso - 100) / (6400 - 100);
  return normalized * 0.3;
};

/**
 * Get simulated exposure brightness adjustment
 */
export const getExposureBrightness = (ev: number): number => {
  return ev * 0.15;
};

/**
 * Generate simulated histogram data
 */
export const generateHistogramData = (
  iso: number,
  exposure: number,
  whiteBalance: number
): { r: number[]; g: number[]; b: number[] } => {
  const bins = 64;
  const r: number[] = [];
  const g: number[] = [];
  const b: number[] = [];

  const brightness = (iso / 6400) * 0.5 + (exposure + 2) / 4 * 0.5;
  const warmth = (whiteBalance - 2000) / 6000;

  for (let i = 0; i < bins; i++) {
    const x = i / bins;
    const base = Math.exp(-((x - brightness) ** 2) / 0.08) * 0.8 + Math.random() * 0.2;
    r.push(Math.min(1, base * (0.8 + warmth * 0.4)));
    g.push(Math.min(1, base));
    b.push(Math.min(1, base * (1.2 - warmth * 0.4)));
  }

  return { r, g, b };
};

/**
 * Snap a value to the nearest step
 */
export const snapToStep = (value: number, steps: readonly number[]): number => {
  let closest = steps[0];
  let minDist = Math.abs(value - steps[0]);

  for (let i = 1; i < steps.length; i++) {
    const dist = Math.abs(value - steps[i]);
    if (dist < minDist) {
      minDist = dist;
      closest = steps[i];
    }
  }

  return closest;
};
