/**
 * TimelapseControls — Professional "Sony Alpha" Style UI.
 * 
 * PHILOSOPHY:
 * - High-speed transitions (No bouncy "alay" animations).
 * - Integrated Control Bands (Matches camera body ergonomics).
 * - Monochrome aesthetic with tactile, high-contrast feedback.
 * 
 * CRITICAL:
 * ALL React hooks (useEffect, useState, etc) must stay at the top.
 */
import React, { useCallback, useEffect, useState, useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  Dimensions, Pressable, FlatList,
} from 'react-native';
import Animated, {
  useSharedValue, useAnimatedStyle, withTiming, FadeIn, FadeOut,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, PRO_CONTROLS } from '../utils/constants';
import { useCameraStore } from '../store/useCameraStore';
import { formatTime, formatShutterSpeed } from '../utils/helpers';

const SW = Dimensions.get('window').width;

// ── Shared Config ─────────────────────────────────────────────
const INTERVALS = [1, 2, 3, 5, 10, 15, 30] as const;
const LIMITS = [null, 50, 100, 200, 500, 1000, 3000, 5000]; // Infinity + counts
const STAR = { interval: 10, limit: 200, iso: 3200, ss: 15, wb: 3800, ev: -0.5 };

type SettingKey = 'none' | 'interval' | 'iso' | 'shutter' | 'limit';

// ── Components ────────────────────────────────────────────────

/** Pro Status Badge: Shown when recording */
const StatusBadge: React.FC<{
  frameCount: number; elapsedSecs: number; interval: number;
}> = ({ frameCount, elapsedSecs, interval }) => {
  const dotOpac = useSharedValue(1);
  useEffect(() => {
    dotOpac.value = withTiming(0.4, { duration: 500 }, () => {
      dotOpac.value = withTiming(1, { duration: 500 });
    });
    const itv = setInterval(() => {
      dotOpac.value = withTiming(0.4, { duration: 500 }, () => {
        dotOpac.value = withTiming(1, { duration: 500 });
      });
    }, 1000);
    return () => clearInterval(itv);
  }, []);
  const dotStyle = useAnimatedStyle(() => ({ opacity: dotOpac.value }));
  const prog = (elapsedSecs % Math.max(interval, 1)) / Math.max(interval, 1);

  return (
    <View style={b.wrap}>
      <View style={b.row}>
        <Animated.View style={[b.dot, dotStyle]} />
        <Text style={b.time}>{formatTime(elapsedSecs)}</Text>
        <Text style={b.frames}>{frameCount} <Text style={{ color: '#444' }}>/</Text> FRAME</Text>
      </View>
      <View style={b.bar}><View style={[b.fill, { width: `${Math.round(prog * 100)}%` }]} /></View>
    </View>
  );
};

const b = StyleSheet.create({
  wrap: { paddingHorizontal: 16, paddingVertical: 12, backgroundColor: 'rgba(0,0,0,0.95)', borderTopWidth: 1, borderColor: '#111' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: COLORS.red },
  time: { color: '#fff', fontSize: 22, fontWeight: '800', fontFamily: 'Courier', flex: 1 },
  frames: { color: '#FFD60A', fontSize: 10, fontWeight: '900', letterSpacing: 1 },
  bar: { height: 1, backgroundColor: '#222', marginTop: 10 },
  fill: { height: '100%', backgroundColor: '#FFD60A' },
});

// ── Main Controller ──────────────────────────────────────────

const TimelapseControls: React.FC = () => {
  // 1. All Store Hooks
  const mode            = useCameraStore((s) => s.mode);
  const isActive        = useCameraStore((s) => s.isTimelapseActive);
  const itv             = useCameraStore((s) => s.timelapseInterval);
  const setItv          = useCameraStore((s) => s.setTimelapseInterval);
  const limit           = useCameraStore((s) => s.timelapseFrameLimit);
  const setLimit        = useCameraStore((s) => s.setTimelapseFrameLimit);
  const preset          = useCameraStore((s) => s.timelapsePreset);
  const setPreset       = useCameraStore((s) => s.setTimelapsePreset);
  const progress        = useCameraStore((s) => s.timelapseProgress);
  const count           = useCameraStore((s) => s.timelapseCaptureCount);
  const iso             = useCameraStore((s) => s.iso);
  const setIso          = useCameraStore((s) => s.setIso);
  const ss              = useCameraStore((s) => s.shutterSpeed);
  const setSS           = useCameraStore((s) => s.setShutterSpeed);
  const setWB           = useCameraStore((s) => s.setWhiteBalance);
  const setEV           = useCameraStore((s) => s.setExposureCompensation);

  // 2. UI States
  const [openKey, setOpenKey] = useState<SettingKey>('none');

  // 3. Animation logic
  const close = useCallback(() => setOpenKey('none'), []);

  const applyStar = useCallback(() => {
    setPreset('star');
    setItv(STAR.interval);
    setLimit(STAR.limit);
    setIso(STAR.iso);
    setSS(STAR.ss);
    setWB(STAR.wb);
    setEV(STAR.ev);
    setOpenKey('none');
  }, [setPreset, setItv, setLimit, setIso, setSS, setWB, setEV]);

  // Hook Stability Check
  if (mode !== 'timelapse') return null;

  // ── Render Components ────────────────────────────────────────

  /** Utilitarian Setting Tab */
  const Tab: React.FC<{ label: string; val: string; active: boolean; onP: () => void }> = ({ label, val, active, onP }) => (
    <TouchableOpacity style={[s.tab, active && s.tabOn]} onPress={onP} activeOpacity={0.8}>
      <Text style={s.tabLab}>{label}</Text>
      <Text style={[s.tabVal, active && s.tabValOn]}>{val}</Text>
    </TouchableOpacity>
  );

  return (
    <View style={s.root}>
      {/* 🔴 RECORDING STATUS */}
      {isActive && <StatusBadge frameCount={count} elapsedSecs={progress} interval={itv} />}

      {/* 🛠️ CONTROL BAND (Professional Fixed Placement) */}
      {!isActive && (
        <View style={s.bandMain}>
          {/* Sub-strip for values if open */}
          {openKey !== 'none' && (
            <Animated.View entering={FadeIn.duration(100)} exiting={FadeOut.duration(80)} style={s.valStrip}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.valScroll}>
                {openKey === 'interval' && INTERVALS.map(v => (
                  <TouchableOpacity key={v} style={[s.valBtn, itv === v && s.valBtnOn]} onPress={() => { setItv(v); setPreset('custom'); }}>
                    <Text style={[s.valText, itv === v && s.valTextOn]}>{v}s</Text>
                  </TouchableOpacity>
                ))}
                {openKey === 'iso' && PRO_CONTROLS.ISO.steps.map(v => (
                  <TouchableOpacity key={v} style={[s.valBtn, iso === v && s.valBtnOn]} onPress={() => { setIso(v); setPreset('custom'); }}>
                    <Text style={[s.valText, iso === v && s.valTextOn]}>{v}</Text>
                  </TouchableOpacity>
                ))}
                {openKey === 'shutter' && PRO_CONTROLS.SHUTTER_SPEED.steps.map(v => (
                  <TouchableOpacity key={v} style={[s.valBtn, ss === v && s.valBtnOn]} onPress={() => { setSS(v); setPreset('custom'); }}>
                    <Text style={[s.valText, ss === v && s.valTextOn]}>{formatShutterSpeed(v)}</Text>
                  </TouchableOpacity>
                ))}
                {openKey === 'limit' && LIMITS.map(v => (
                  <TouchableOpacity key={String(v)} style={[s.valBtn, limit === v && s.valBtnOn]} onPress={() => { setLimit(v); setPreset('custom'); }}>
                    <Text style={[s.valText, limit === v && s.valTextOn]}>{v === null ? '∞' : v}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
              <TouchableOpacity onPress={close} style={s.valDone}><Ionicons name="checkmark" size={18} color="#FFD60A" /></TouchableOpacity>
            </Animated.View>
          )}

          {/* Main Top Row (Integrated Chips) */}
          <View style={s.rowMain}>
            <TouchableOpacity style={[s.starBtn, preset === 'star' && s.starBtnOn]} onPress={preset === 'star' ? () => setPreset('custom') : applyStar}>
              <Ionicons name="sparkles" size={14} color={preset === 'star' ? '#FFD60A' : '#666'} />
            </TouchableOpacity>
            
            <View style={s.vSep} />

            <Tab label="INTERVAL" val={`${itv}s`} active={openKey === 'interval'} onP={() => setOpenKey('interval')} />
            <Tab label="ISO" val={`${iso}`} active={openKey === 'iso'} onP={() => setOpenKey('iso')} />
            <Tab label="SHUTTER" val={formatShutterSpeed(ss)} active={openKey === 'shutter'} onP={() => setOpenKey('shutter')} />
            <Tab label="LIMIT" val={limit === null ? '∞' : String(limit)} active={openKey === 'limit'} onP={() => setOpenKey('limit')} />
          </View>
        </View>
      )}
    </View>
  );
};

const s = StyleSheet.create({
  root: { width: SW, marginBottom: 12 },
  
  // Professional Integrated Control Band
  bandMain: { backgroundColor: 'rgba(0,0,0,0.85)', paddingVertical: 10 },
  
  // Value Select Strip (Horizontal Wheel)
  valStrip: {
    height: 48, backgroundColor: '#111', flexDirection: 'row', alignItems: 'center',
    borderTopWidth: 0.5, borderBottomWidth: 0.5, borderColor: '#222',
  },
  valScroll: { paddingHorizontal: 16, alignItems: 'center', gap: 14 },
  valBtn: { paddingHorizontal: 10, height: 32, justifyContent: 'center', borderRadius: 4 },
  valBtnOn: { backgroundColor: '#FFD60A' },
  valText: { color: '#888', fontSize: 13, fontWeight: '700' },
  valTextOn: { color: '#000' },
  valDone: { paddingHorizontal: 16, height: '100%', justifyContent: 'center', borderLeftWidth: 1, borderColor: '#222' },

  // Summary Row (Tabs)
  rowMain: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, height: 42 },
  starBtn: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center', borderRadius: 4, backgroundColor: '#000', borderWidth: 1, borderColor: '#222' },
  starBtnOn: { borderColor: '#FFD60A33' },
  vSep: { width: 1, height: 20, backgroundColor: '#222', marginHorizontal: 8 },

  tab: { flex: 1, height: 34, justifyContent: 'center', alignItems: 'center', borderRadius: 4 },
  tabOn: { backgroundColor: '#181818', borderBottomWidth: 1.5, borderColor: '#FFD60A' },
  tabLab: { color: '#555', fontSize: 7, fontWeight: '900', letterSpacing: 0.5 },
  tabVal: { color: '#bbb', fontSize: 12, fontWeight: '700', marginTop: 1 },
  tabValOn: { color: '#FFD60A' },
});

export default React.memo(TimelapseControls);
