import React, { type ReactNode, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AppRoot } from './src/AppRoot';
import { AnimatedSplashScreen } from './src/components/AnimatedSplashScreen';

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

export default function App() {
  const [splashVisible, setSplashVisible] = useState(true);

  return (
    <AppErrorBoundary>
      <View style={styles.shell}>
        {!splashVisible ? <AppRoot initialScreen="result" /> : null}
        {splashVisible ? (
          <AnimatedSplashScreen onFinish={() => setSplashVisible(false)} />
        ) : null}
      </View>
    </AppErrorBoundary>
  );
}

const styles = StyleSheet.create({
  shell: {
    flex: 1,
    backgroundColor: '#000814',
  },
  fallback: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#fff',
  },
  fallbackTitle: { fontSize: 18, fontWeight: '800', marginBottom: 10, color: '#111827' },
  fallbackBody: { fontSize: 14, color: '#4b5563', lineHeight: 22 },
});
