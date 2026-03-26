import React from 'react';
import { View, StyleSheet } from 'react-native';
import { COLORS, LAYOUT } from '../utils/constants';

interface GridOverlayProps {
  visible: boolean;
}

const GridOverlay: React.FC<GridOverlayProps> = ({ visible }) => {
  if (!visible) return null;

  return (
    <View style={styles.container} pointerEvents="none">
      {/* Vertical lines */}
      <View style={[styles.verticalLine, { left: '33.33%' }]} />
      <View style={[styles.verticalLine, { left: '66.66%' }]} />
      {/* Horizontal lines */}
      <View style={[styles.horizontalLine, { top: '33.33%' }]} />
      <View style={[styles.horizontalLine, { top: '66.66%' }]} />
      {/* Center cross */}
      <View style={styles.centerCross}>
        <View style={styles.centerH} />
        <View style={styles.centerV} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 5,
  },
  verticalLine: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 0.5,
    backgroundColor: COLORS.gridLine,
  },
  horizontalLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 0.5,
    backgroundColor: COLORS.gridLine,
  },
  centerCross: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    width: 20,
    height: 20,
    marginLeft: -10,
    marginTop: -10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerH: {
    position: 'absolute',
    width: 16,
    height: 0.5,
    backgroundColor: 'rgba(255, 255, 255, 0.35)',
  },
  centerV: {
    position: 'absolute',
    width: 0.5,
    height: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.35)',
  },
});

export default React.memo(GridOverlay);
