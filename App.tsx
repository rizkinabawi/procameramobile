import React from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StyleSheet } from 'react-native';
import CameraScreen from './src/screens/CameraScreen';

export default function App() {
  return (
    <GestureHandlerRootView style={styles.root}>
      <CameraScreen />
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
