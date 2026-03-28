/**
 * ProfileStrip — Sony-style camera profile selector
 * Horizontal scrolling strip with opacity fade effect.
 * Center = active (opacity 1.0, accent color)
 * Adjacent = 0.65, Further = 0.35
 * Snaps to each item on release.
 */
import React, { useCallback, useRef } from 'react';
import {
  View, Text, StyleSheet, FlatList,
  TouchableOpacity, Dimensions,
} from 'react-native';
import { COLORS } from '../utils/constants';
import { useCameraStore, PictureProfile } from '../store/useCameraStore';
import { PICTURE_PROFILES } from './SettingsPanel';

const ITEM_W = 52;
const ITEM_GAP = 4;
const ITEM_STRIDE = ITEM_W + ITEM_GAP;
const SCREEN_W = Dimensions.get('window').width;
const PADDING = (SCREEN_W - ITEM_W) / 2; // center-first-item padding

const ProfileStrip: React.FC = () => {
  const pictureProfile = useCameraStore((s) => s.pictureProfile);
  const setPictureProfile = useCameraStore((s) => s.setPictureProfile);
  const setIso = useCameraStore((s) => s.setIso);
  const setWhiteBalance = useCameraStore((s) => s.setWhiteBalance);
  const setExposureCompensation = useCameraStore((s) => s.setExposureCompensation);
  const mode = useCameraStore((s) => s.mode);

  const listRef = useRef<FlatList>(null);
  const currentIndex = PICTURE_PROFILES.findIndex(p => p.id === pictureProfile);

  // ALL hooks before any early return
  const handleSelect = useCallback((profile: typeof PICTURE_PROFILES[0], index: number) => {
    setPictureProfile(profile.id);
    setIso(profile.defaultIso);
    setWhiteBalance(profile.defaultWb);
    setExposureCompensation(profile.defaultEv);
    listRef.current?.scrollToIndex({ index, animated: true, viewPosition: 0.5 });
  }, [setPictureProfile, setIso, setWhiteBalance, setExposureCompensation]);

  const renderItem = useCallback(({ item, index }: { item: typeof PICTURE_PROFILES[0]; index: number }) => {
    const distance = Math.abs(index - currentIndex);
    const opacity = distance === 0 ? 1.0 : distance === 1 ? 0.6 : distance === 2 ? 0.35 : 0.18;
    const scale   = distance === 0 ? 1.0 : distance === 1 ? 0.9 : 0.8;
    const isActive = item.id === pictureProfile;
    return (
      <TouchableOpacity
        onPress={() => handleSelect(item, index)}
        activeOpacity={0.7}
        style={[ps.item, isActive && ps.itemActive, { opacity, transform: [{ scale }] }]}
      >
        <Text style={[ps.label, isActive && ps.labelActive]} numberOfLines={1}>{item.id}</Text>
        <Text style={[ps.sublabel, isActive && ps.sublabelActive]} numberOfLines={1}>{item.label}</Text>
      </TouchableOpacity>
    );
  }, [currentIndex, pictureProfile, handleSelect]);

  // Hide in video/timelapse modes — early return AFTER all hooks
  if (mode === 'video' || mode === 'timelapse') return null;

  return (
    <View style={ps.container}>
      <FlatList
        ref={listRef}
        data={PICTURE_PROFILES}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        horizontal
        showsHorizontalScrollIndicator={false}
        snapToInterval={ITEM_STRIDE}
        snapToAlignment="center"
        decelerationRate="fast"
        contentContainerStyle={{ paddingHorizontal: PADDING }}
        getItemLayout={(_, index) => ({
          length: ITEM_STRIDE,
          offset: ITEM_STRIDE * index,
          index,
        })}
        initialScrollIndex={Math.max(0, currentIndex)}
        onScrollToIndexFailed={() => {}}
      />
    </View>
  );
};

const ps = StyleSheet.create({
  container: {
    height: 46,
    borderTopWidth: 0.5,
    borderTopColor: 'rgba(255,255,255,0.07)',
    justifyContent: 'center',
  },
  item: {
    width: ITEM_W,
    marginHorizontal: ITEM_GAP / 2,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  itemActive: {
    borderColor: `${COLORS.accent}55`,
    backgroundColor: `${COLORS.accent}10`,
  },
  label: {
    color: COLORS.textTertiary,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  labelActive: { color: COLORS.accent },
  sublabel: {
    color: 'rgba(255,255,255,0.2)',
    fontSize: 7,
    marginTop: 1,
  },
  sublabelActive: { color: `${COLORS.accent}99` },
});

export default React.memo(ProfileStrip);
