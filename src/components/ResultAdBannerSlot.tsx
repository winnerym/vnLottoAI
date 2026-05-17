import { Platform, StyleSheet, Text, View } from 'react-native';
import { LotteryResultBannerAd } from './LotteryResultBannerAd';

/** 빠른검색 바텀시트·복권결과 전통복권 구역 하단 공통 광고 예약 높이 */
export const RESULT_AD_BANNER_HEIGHT = 60;

export function ResultAdBannerSlot() {
  return (
    <View style={styles.wrap} accessibilityLabel="광고">
      <View style={styles.adInner}>
        <LotteryResultBannerAd embedded />
      </View>
      {Platform.OS === 'web' ? (
        <Text style={styles.placeholder} pointerEvents="none">
          AD 60×100%
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    height: RESULT_AD_BANNER_HEIGHT,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    borderTopWidth: 1,
    borderTopColor: 'rgba(148, 163, 184, 0.2)',
    backgroundColor: 'rgba(0, 0, 0, 0.35)',
    overflow: 'hidden',
    marginBottom: 4,
  },
  adInner: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholder: {
    color: '#475569',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
  },
});
