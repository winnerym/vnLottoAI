import React, { type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AppRoot } from './src/AppRoot';

type BoundaryState = { error: Error | null };

class AppErrorBoundary extends React.Component<{ children: ReactNode }, BoundaryState> {
  state: BoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): BoundaryState {
    return { error };
  }

  render() {
    const { error } = this.state;
    if (error) {
      return (
        <View style={styles.fallback} accessibilityRole="alert">
          <Text style={styles.fallbackTitle}>앱을 불러오지 못했습니다</Text>
          <Text style={styles.fallbackBody}>{error.message}</Text>
        </View>
      );
    }
    return this.props.children;
  }
}

const styles = StyleSheet.create({
  fallback: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#fff',
  },
  fallbackTitle: { fontSize: 18, fontWeight: '800', marginBottom: 10, color: '#111827' },
  fallbackBody: { fontSize: 14, color: '#4b5563', lineHeight: 22 },
});

export default function App() {
  return (
    <AppErrorBoundary>
      <AppRoot />
    </AppErrorBoundary>
  );
}
