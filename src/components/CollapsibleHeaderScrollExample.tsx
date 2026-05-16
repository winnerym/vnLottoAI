/**
 * Collapsible Header 예제
 * — 스크롤 시 큰 제목이 위로 사라지고, 상단에 작은 제목줄이 Sticky처럼 나타남 (Animated)
 *
 * 사용: 화면에 `<CollapsibleHeaderScrollExample />` 만 넣거나, 패턴을 복사해 적용하세요.
 */
import { useRef } from 'react';
import {
  Animated,
  Platform,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';

const HEADER_MAX = 112;
const COLLAPSE_RANGE = 72;
const STICKY_BAR_H = 52;

export function CollapsibleHeaderScrollExample() {
  const scrollY = useRef(new Animated.Value(0)).current;

  const stickyOpacity = scrollY.interpolate({
    inputRange: [0, COLLAPSE_RANGE * 0.35, COLLAPSE_RANGE],
    outputRange: [0, 0.55, 1],
    extrapolate: 'clamp',
  });

  const stickyTranslateY = scrollY.interpolate({
    inputRange: [0, COLLAPSE_RANGE],
    outputRange: [-8, 0],
    extrapolate: 'clamp',
  });

  const bigTitleOpacity = scrollY.interpolate({
    inputRange: [0, COLLAPSE_RANGE * 0.45, COLLAPSE_RANGE],
    outputRange: [1, 0.35, 0],
    extrapolate: 'clamp',
  });

  const bigTitleScale = scrollY.interpolate({
    inputRange: [0, COLLAPSE_RANGE],
    outputRange: [1, 0.92],
    extrapolate: 'clamp',
  });

  const bigTitleTranslateY = scrollY.interpolate({
    inputRange: [0, COLLAPSE_RANGE],
    outputRange: [0, -18],
    extrapolate: 'clamp',
  });

  const topInset =
    Platform.OS === 'android' ? (StatusBar.currentHeight ?? 0) : 0;

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.shell}>
        {/* Sticky 작은 제목 — 스크롤에 따라 나타남 */}
        <Animated.View
          pointerEvents="box-none"
          style={[
            styles.stickyBar,
            {
              paddingTop: topInset + 6,
              height: STICKY_BAR_H + topInset + 6,
              opacity: stickyOpacity,
              transform: [{ translateY: stickyTranslateY }],
            },
          ]}
        >
          <Text style={styles.stickyTitle} numberOfLines={1}>
            작은 제목 · Sticky
          </Text>
        </Animated.View>

        <Animated.ScrollView
          showsVerticalScrollIndicator
          scrollEventThrottle={16}
          onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], {
            useNativeDriver: false,
          })}
          contentContainerStyle={styles.scrollContent}
        >
          {/* 큰 제목 영역 — 스크롤과 함께 올라가며 흐려짐 */}
          <Animated.View
            style={[
              styles.heroBlock,
              { minHeight: HEADER_MAX },
              {
                opacity: bigTitleOpacity,
                transform: [{ translateY: bigTitleTranslateY }, { scale: bigTitleScale }],
              },
            ]}
          >
            <Text style={styles.bigTitle}>큰 제목</Text>
            <Text style={styles.bigSubtitle}>아래로 스크롤하면 접힙니다</Text>
          </Animated.View>

          {Array.from({ length: 28 }, (_, i) => (
            <View key={i} style={styles.row}>
              <Text style={styles.rowText}>본문 줄 {i + 1}</Text>
            </View>
          ))}
        </Animated.ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  shell: {
    flex: 1,
  },
  stickyBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 20,
    justifyContent: 'flex-end',
    paddingBottom: 10,
    paddingHorizontal: 16,
    backgroundColor: 'rgba(248, 250, 252, 0.94)',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(15, 23, 42, 0.12)',
  },
  stickyTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0f172a',
  },
  scrollContent: {
    paddingBottom: 40,
  },
  heroBlock: {
    paddingHorizontal: 20,
    paddingTop: 8,
    justifyContent: 'center',
  },
  bigTitle: {
    fontSize: 34,
    fontWeight: '900',
    color: '#0f172a',
    letterSpacing: -0.5,
  },
  bigSubtitle: {
    marginTop: 10,
    fontSize: 15,
    color: '#64748b',
    fontWeight: '600',
  },
  row: {
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(148, 163, 184, 0.35)',
  },
  rowText: {
    fontSize: 16,
    color: '#334155',
  },
});
