import React, { useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  interpolate,
  Extrapolation,
  runOnJS,
} from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { COLORS, PRO_CONTROLS, LAYOUT, ANIMATION } from '../utils/constants';
import { useCameraStore } from '../store/useCameraStore';
import { formatShutterSpeed, formatExposure, clamp, mapRange } from '../utils/helpers';

const SLIDER_WIDTH = LAYOUT.SCREEN_WIDTH - 80;
const SLIDER_HEIGHT = 40;
const KNOB_SIZE = 24;
const TICK_HEIGHT = 12;

// === ProSlider Component ===
interface ProSliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  steps?: readonly number[];
  unit?: string;
  formatValue?: (v: number) => string;
  onChange: (value: number) => void;
  isActive: boolean;
  onActivate: () => void;
  color?: string;
}

const ProSlider: React.FC<ProSliderProps> = ({
  label,
  value,
  min,
  max,
  steps,
  unit = '',
  formatValue,
  onChange,
  isActive,
  onActivate,
  color = COLORS.accent,
}) => {
  const translateX = useSharedValue(
    ((value - min) / (max - min)) * SLIDER_WIDTH
  );
  const knobScale = useSharedValue(1);

  const updateValue = useCallback(
    (x: number) => {
      const normalizedX = clamp(x, 0, SLIDER_WIDTH);
      const rawValue = mapRange(normalizedX, 0, SLIDER_WIDTH, min, max);

      if (steps && steps.length > 0) {
        // Snap to nearest step
        let closest = steps[0];
        let closestDist = Math.abs(rawValue - steps[0]);
        for (const step of steps) {
          const dist = Math.abs(rawValue - step);
          if (dist < closestDist) {
            closestDist = dist;
            closest = step;
          }
        }
        onChange(closest);
      } else {
        onChange(Math.round(rawValue));
      }
    },
    [min, max, steps, onChange]
  );

  const panGesture = Gesture.Pan()
    .onBegin(() => {
      knobScale.value = withSpring(1.3, ANIMATION.SPRING_SNAPPY);
      runOnJS(onActivate)();
    })
    .onUpdate((event) => {
      const newX = clamp(
        ((value - min) / (max - min)) * SLIDER_WIDTH + event.translationX,
        0,
        SLIDER_WIDTH
      );
      translateX.value = newX;
      runOnJS(updateValue)(newX);
    })
    .onEnd(() => {
      knobScale.value = withSpring(1, ANIMATION.SPRING_CONFIG);
      translateX.value = withTiming(
        ((value - min) / (max - min)) * SLIDER_WIDTH,
        { duration: 100 }
      );
    });

  React.useEffect(() => {
    translateX.value = withTiming(
      ((value - min) / (max - min)) * SLIDER_WIDTH,
      { duration: 150 }
    );
  }, [value, min, max]);

  const knobStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value - KNOB_SIZE / 2 },
      { scale: knobScale.value },
    ],
  }));

  const fillStyle = useAnimatedStyle(() => ({
    width: translateX.value,
  }));

  const glowStyle = useAnimatedStyle(() => ({
    left: translateX.value - 20,
    opacity: isActive ? 0.4 : 0,
  }));

  const displayValue = formatValue
    ? formatValue(value)
    : `${value}${unit}`;

  return (
    <TouchableOpacity activeOpacity={1} onPress={onActivate} style={styles.sliderContainer}>
      <View style={styles.sliderHeader}>
        <Text style={[styles.sliderLabel, isActive && { color }]}>
          {label}
        </Text>
        <Text style={[styles.sliderValue, isActive && { color }]}>
          {displayValue}
        </Text>
      </View>

      <View style={styles.sliderTrack}>
        {/* Tick marks */}
        {steps && steps.map((step, i) => {
          const pos = ((step - min) / (max - min)) * SLIDER_WIDTH;
          return (
            <View
              key={i}
              style={[
                styles.tick,
                {
                  left: pos,
                  height: step === value ? TICK_HEIGHT + 4 : TICK_HEIGHT,
                  backgroundColor:
                    step === value ? color : 'rgba(255,255,255,0.2)',
                },
              ]}
            />
          );
        })}

        {/* Fill track */}
        <Animated.View style={[styles.sliderFill, { backgroundColor: color }, fillStyle]} />

        {/* Glow */}
        <Animated.View style={[styles.knobGlow, { backgroundColor: color }, glowStyle]} />

        {/* Knob */}
        <GestureDetector gesture={panGesture}>
          <Animated.View style={[styles.knob, knobStyle]}>
            <View style={[styles.knobInner, { backgroundColor: color }]} />
          </Animated.View>
        </GestureDetector>
      </View>
    </TouchableOpacity>
  );
};

// === ProControls Panel ===
const ProControls: React.FC = () => {
  const showProPanel = useCameraStore((s) => s.showProPanel);
  const setShowProPanel = useCameraStore((s) => s.setShowProPanel);
  const iso = useCameraStore((s) => s.iso);
  const setIso = useCameraStore((s) => s.setIso);
  const shutterSpeed = useCameraStore((s) => s.shutterSpeed);
  const setShutterSpeed = useCameraStore((s) => s.setShutterSpeed);
  const whiteBalance = useCameraStore((s) => s.whiteBalance);
  const setWhiteBalance = useCameraStore((s) => s.setWhiteBalance);
  const focus = useCameraStore((s) => s.focus);
  const setFocus = useCameraStore((s) => s.setFocus);
  const exposureCompensation = useCameraStore((s) => s.exposureCompensation);
  const setExposureCompensation = useCameraStore((s) => s.setExposureCompensation);
  const activeControl = useCameraStore((s) => s.activeProControl);
  const setActiveControl = useCameraStore((s) => s.setActiveProControl);

  const panelTranslateY = useSharedValue(showProPanel ? 0 : LAYOUT.PRO_PANEL_HEIGHT);

  React.useEffect(() => {
    panelTranslateY.value = withSpring(showProPanel ? 0 : LAYOUT.PRO_PANEL_HEIGHT, {
      damping: 20,
      stiffness: 150,
    });
  }, [showProPanel]);

  const panelStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: panelTranslateY.value }],
    opacity: interpolate(
      panelTranslateY.value,
      [0, LAYOUT.PRO_PANEL_HEIGHT],
      [1, 0],
      Extrapolation.CLAMP
    ),
  }));

  if (!showProPanel) return null;

  return (
    <Animated.View style={[styles.panel, panelStyle]}>
      {/* Panel header with close button */}
      <View style={styles.panelHeader}>
        <View style={styles.panelHandle} />
        <View style={styles.panelTitleRow}>
          <Text style={styles.panelTitle}>PRO CONTROLS</Text>
          <TouchableOpacity
            style={styles.closeBtn}
            onPress={() => setShowProPanel(false)}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          >
            <Text style={styles.closeBtnText}>✕</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.slidersContainer}>
        <ProSlider
          label={PRO_CONTROLS.ISO.label}
          value={iso}
          min={PRO_CONTROLS.ISO.min}
          max={PRO_CONTROLS.ISO.max}
          steps={PRO_CONTROLS.ISO.steps}
          onChange={setIso}
          isActive={activeControl === 'iso'}
          onActivate={() => setActiveControl('iso')}
        />
        <ProSlider
          label={PRO_CONTROLS.SHUTTER_SPEED.label}
          value={shutterSpeed}
          min={PRO_CONTROLS.SHUTTER_SPEED.min}
          max={PRO_CONTROLS.SHUTTER_SPEED.max}
          steps={PRO_CONTROLS.SHUTTER_SPEED.steps}
          formatValue={formatShutterSpeed}
          onChange={setShutterSpeed}
          isActive={activeControl === 'shutter'}
          onActivate={() => setActiveControl('shutter')}
          color="#4FC3F7"
        />
        <ProSlider
          label={PRO_CONTROLS.WHITE_BALANCE.label}
          value={whiteBalance}
          min={PRO_CONTROLS.WHITE_BALANCE.min}
          max={PRO_CONTROLS.WHITE_BALANCE.max}
          steps={PRO_CONTROLS.WHITE_BALANCE.steps}
          unit={PRO_CONTROLS.WHITE_BALANCE.unit}
          onChange={setWhiteBalance}
          isActive={activeControl === 'wb'}
          onActivate={() => setActiveControl('wb')}
          color="#FFB74D"
        />
        <ProSlider
          label={PRO_CONTROLS.FOCUS.label}
          value={focus}
          min={PRO_CONTROLS.FOCUS.min}
          max={PRO_CONTROLS.FOCUS.max}
          onChange={setFocus}
          isActive={activeControl === 'focus'}
          onActivate={() => setActiveControl('focus')}
          color="#81C784"
        />
        <ProSlider
          label={PRO_CONTROLS.EXPOSURE.label}
          value={exposureCompensation}
          min={PRO_CONTROLS.EXPOSURE.min}
          max={PRO_CONTROLS.EXPOSURE.max}
          steps={PRO_CONTROLS.EXPOSURE.steps}
          formatValue={formatExposure}
          onChange={setExposureCompensation}
          isActive={activeControl === 'ev'}
          onActivate={() => setActiveControl('ev')}
          color="#CE93D8"
        />
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  panel: {
    width: '100%',
    backgroundColor: 'rgba(14, 14, 14, 0.98)',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 4,
    borderTopWidth: 0.5,
    borderColor: 'rgba(255, 255, 255, 0.10)',
  },
  panelHeader: {
    alignItems: 'center',
    marginBottom: 8,
  },
  panelHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    marginBottom: 6,
  },
  panelTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    position: 'relative',
  },
  panelTitle: {
    color: COLORS.textSecondary,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 2,
  },
  closeBtn: {
    position: 'absolute',
    right: 0,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 14,
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtnText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: '700',
  },
  slidersContainer: {
    flex: 1,
    justifyContent: 'space-evenly',
  },
  sliderContainer: {
    marginBottom: 2,
  },
  sliderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  sliderLabel: {
    color: COLORS.textSecondary,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.5,
  },
  sliderValue: {
    color: COLORS.textPrimary,
    fontSize: 12,
    fontWeight: '600',
    fontFamily: 'Courier',
  },
  sliderTrack: {
    height: SLIDER_HEIGHT,
    justifyContent: 'center',
    position: 'relative',
  },
  sliderFill: {
    position: 'absolute',
    left: 0,
    height: 2,
    borderRadius: 1,
    opacity: 0.6,
  },
  tick: {
    position: 'absolute',
    bottom: (SLIDER_HEIGHT - TICK_HEIGHT) / 2,
    width: 1,
    borderRadius: 0.5,
  },
  knob: {
    position: 'absolute',
    width: KNOB_SIZE,
    height: KNOB_SIZE,
    borderRadius: KNOB_SIZE / 2,
    backgroundColor: 'rgba(40, 40, 40, 0.8)',
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    top: (SLIDER_HEIGHT - KNOB_SIZE) / 2,
  },
  knobInner: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  knobGlow: {
    position: 'absolute',
    width: 40,
    height: 40,
    borderRadius: 20,
    top: 0,
  },
});

export default React.memo(ProControls);
