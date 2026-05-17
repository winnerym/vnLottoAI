import type { ComponentType } from 'react';
import { StyleSheet, View } from 'react-native';

/** 복권 결과 화면 전용: 결과 블록 바로 아래, 상단 여백으로 구역 분리 */
const BANNER_TOP_GAP = 20;

export function LotteryResultBannerAd({ embedded = false }: { embedded?: boolean }) {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const { BannerAd, BannerAdSize, TestIds } = require('react-native-google-mobile-ads') as {
    BannerAd: ComponentType<{
      unitId: string;
      size: string;
      requestOptions?: { requestNonPersonalizedAdsOnly?: boolean };
    }>;
    BannerAdSize: { ANCHORED_ADAPTIVE_BANNER: string };
    TestIds: { BANNER: string };
  };

  return (
    <View style={[styles.wrap, embedded && styles.wrapEmbedded]}>
      <BannerAd
        unitId={TestIds.BANNER}
        size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
        requestOptions={{ requestNonPersonalizedAdsOnly: true }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginTop: BANNER_TOP_GAP,
    width: '100%',
    alignSelf: 'stretch',
    alignItems: 'center',
  },
  wrapEmbedded: {
    marginTop: 0,
  },
});
