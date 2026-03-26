import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  withSpring,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { COLORS } from '../utils/constants';
import { useCameraStore } from '../store/useCameraStore';

const BurstCounter: React.FC = () => {
  const isBurstMode = useCameraStore((s) => s.isBurstMode);
  const burstCount = useCameraStore((s) => s.burstCount);
  const scale = useSharedValue(1);

  React.useEffect(() => {
    if (burstCount > 0) {
      scale.value = withSequence(
        withTiming(1.3, { duration: 80 }),
        withSpring(1, { damping: 15, stiffness: 200 })
      );
    }
  }, [burstCount]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  if (!isBurstMode || burstCount === 0) return null;

  return (
    <Animated.View style={[styles.container, animStyle]}>
      <View style={styles.badge}>
        <Text style={styles.icon}>⚡</Text>
        <Text style={styles.count}>{burstCount}</Text>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 12,
    left: '50%',
    marginLeft: -30,
    zIndex: 20,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(232, 116, 14, 0.9)',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 16,
    gap: 4,
  },
  icon: {
    fontSize: 12,
  },
  count: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '700',
    fontFamily: 'Courier',
  },
});

export default React.memo(BurstCounter);
