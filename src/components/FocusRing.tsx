import React, { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSequence,
  withTiming,
  withDelay,
  Easing,
} from 'react-native-reanimated';
import { COLORS } from '../utils/constants';

interface FocusRingProps {
  x: number;
  y: number;
  visible: boolean;
}

const FocusRing: React.FC<FocusRingProps> = ({ x, y, visible }) => {
  const scale = useSharedValue(1.5);
  const opacity = useSharedValue(0);
  const borderOpacity = useSharedValue(1);

  useEffect(() => {
    if (visible) {
      scale.value = 1.5;
      opacity.value = 1;
      borderOpacity.value = 1;

      scale.value = withSequence(
        withTiming(1, { duration: 300, easing: Easing.out(Easing.cubic) }),
        withTiming(0.95, { duration: 100, easing: Easing.inOut(Easing.ease) }),
        withTiming(1, { duration: 100, easing: Easing.inOut(Easing.ease) })
      );

      borderOpacity.value = withSequence(
        withTiming(1, { duration: 300 }),
        withDelay(800, withTiming(0.5, { duration: 500 }))
      );

      opacity.value = withDelay(1500, withTiming(0, { duration: 400 }));
    } else {
      opacity.value = withTiming(0, { duration: 200 });
    }
  }, [visible, x, y]);

  const containerStyle = useAnimatedStyle(() => ({
    position: 'absolute',
    left: x - 35,
    top: y - 35,
    width: 70,
    height: 70,
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));

  const ringStyle = useAnimatedStyle(() => ({
    width: 70,
    height: 70,
    borderWidth: 1.5,
    borderColor: COLORS.accent,
    borderRadius: 2,
    opacity: borderOpacity.value,
  }));

  const cornerSize = 12;
  const cornerStyle = {
    position: 'absolute' as const,
    width: cornerSize,
    height: cornerSize,
    borderColor: COLORS.accent,
  };

  return (
    <Animated.View style={containerStyle}>
      <Animated.View style={ringStyle}>
        {/* Corner accents - Sony style */}
        <Animated.View
          style={[
            cornerStyle,
            { top: -1, left: -1, borderTopWidth: 2, borderLeftWidth: 2 },
          ]}
        />
        <Animated.View
          style={[
            cornerStyle,
            { top: -1, right: -1, borderTopWidth: 2, borderRightWidth: 2 },
          ]}
        />
        <Animated.View
          style={[
            cornerStyle,
            { bottom: -1, left: -1, borderBottomWidth: 2, borderLeftWidth: 2 },
          ]}
        />
        <Animated.View
          style={[
            cornerStyle,
            { bottom: -1, right: -1, borderBottomWidth: 2, borderRightWidth: 2 },
          ]}
        />
      </Animated.View>
    </Animated.View>
  );
};

export default React.memo(FocusRing);
