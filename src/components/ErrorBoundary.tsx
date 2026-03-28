/**
 * ErrorBoundary — Catches any render/lifecycle errors.
 * Shows a friendly recovery screen instead of crashing the entire app.
 */
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface Props { children: React.ReactNode; }
interface State { hasError: boolean; errorMessage: string; }

export class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, errorMessage: error?.message ?? 'Unknown error' };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('[ErrorBoundary] caught:', error.message, '\n', info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <View style={s.container}>
          <Ionicons name="alert-circle-outline" size={52} color="#FF3B30" />
          <Text style={s.title}>Something went wrong</Text>
          <Text style={s.message} numberOfLines={4}>{this.state.errorMessage}</Text>
          <TouchableOpacity
            style={s.btn}
            onPress={() => this.setState({ hasError: false, errorMessage: '' })}
          >
            <Text style={s.btnText}>Try Again</Text>
          </TouchableOpacity>
        </View>
      );
    }
    return this.props.children;
  }
}

const s = StyleSheet.create({
  container: {
    flex: 1, backgroundColor: '#0A0A0A',
    alignItems: 'center', justifyContent: 'center', padding: 32,
  },
  title: { color: '#fff', fontSize: 20, fontWeight: '700', marginTop: 14, marginBottom: 8 },
  message: { color: '#8A8A8A', fontSize: 13, textAlign: 'center', lineHeight: 20, marginBottom: 24 },
  btn: {
    backgroundColor: '#E8740E', paddingHorizontal: 32, paddingVertical: 13,
    borderRadius: 24,
  },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
});
