import React, { useMemo } from 'react';
import { View, StyleSheet } from 'react-native';
import { COLORS } from '../utils/constants';
import { useCameraStore } from '../store/useCameraStore';
import { generateHistogramData } from '../utils/helpers';

const HISTOGRAM_WIDTH = 120;
const HISTOGRAM_HEIGHT = 60;
const BINS = 64;

const Histogram: React.FC = () => {
  const iso = useCameraStore((s) => s.iso);
  const exposureCompensation = useCameraStore((s) => s.exposureCompensation);
  const whiteBalance = useCameraStore((s) => s.whiteBalance);
  const showHistogram = useCameraStore((s) => s.showHistogram);

  const data = useMemo(
    () => generateHistogramData(iso, exposureCompensation, whiteBalance),
    [iso, exposureCompensation, whiteBalance]
  );

  if (!showHistogram) return null;

  const barWidth = HISTOGRAM_WIDTH / BINS;

  return (
    <View style={styles.container}>
      <View style={styles.histogramBox}>
        {/* Red channel */}
        {data.r.map((val, i) => (
          <View
            key={`r-${i}`}
            style={[
              styles.bar,
              {
                left: i * barWidth,
                height: val * HISTOGRAM_HEIGHT,
                backgroundColor: COLORS.histoRed,
                width: barWidth,
              },
            ]}
          />
        ))}
        {/* Green channel */}
        {data.g.map((val, i) => (
          <View
            key={`g-${i}`}
            style={[
              styles.bar,
              {
                left: i * barWidth,
                height: val * HISTOGRAM_HEIGHT,
                backgroundColor: COLORS.histoGreen,
                width: barWidth,
              },
            ]}
          />
        ))}
        {/* Blue channel */}
        {data.b.map((val, i) => (
          <View
            key={`b-${i}`}
            style={[
              styles.bar,
              {
                left: i * barWidth,
                height: val * HISTOGRAM_HEIGHT,
                backgroundColor: COLORS.histoBlue,
                width: barWidth,
              },
            ]}
          />
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 8,
    right: 8,
    zIndex: 10,
  },
  histogramBox: {
    width: HISTOGRAM_WIDTH,
    height: HISTOGRAM_HEIGHT,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    borderRadius: 6,
    overflow: 'hidden',
    borderWidth: 0.5,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  bar: {
    position: 'absolute',
    bottom: 0,
  },
});

export default React.memo(Histogram);
