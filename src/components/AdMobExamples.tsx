import { useCallback, useState, type ComponentType } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

/**
 * Google 공식 테스트용 Ad unit ID(TestIds) + 테스트 앱 ID는 app.json 플러그인에 설정됨.
 * 웹에서는 네이티브 모듈이 없으므로 아무것도 렌더하지 않습니다.
 */

export function AdMobBannerExample() {
  if (Platform.OS === 'web') return null;

  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const { BannerAd, BannerAdSize, TestIds } = require('react-native-google-mobile-ads') as {
    BannerAd: ComponentType<{
      unitId: string;
      size: string;
      requestOptions?: { requestNonPersonalizedAdsOnly?: boolean };
    }>;
    BannerAdSize: { LARGE_ANCHORED_ADAPTIVE_BANNER: string };
    TestIds: { ADAPTIVE_BANNER: string };
  };

  return (
    <View style={bannerStyles.wrap}>
      <BannerAd
        unitId={TestIds.ADAPTIVE_BANNER}
        size={BannerAdSize.LARGE_ANCHORED_ADAPTIVE_BANNER}
        requestOptions={{ requestNonPersonalizedAdsOnly: true }}
      />
    </View>
  );
}

const bannerStyles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    backgroundColor: '#ffffff',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: '#e5e7eb',
  },
});

export function AdMobInterstitialExample() {
  const [loading, setLoading] = useState(false);

  const onPress = useCallback(() => {
    if (Platform.OS === 'web') return;

    setLoading(true);
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { InterstitialAd, AdEventType, TestIds } = require('react-native-google-mobile-ads') as {
      InterstitialAd: {
        createForAdRequest: (
          id: string,
          opts?: { requestNonPersonalizedAdsOnly?: boolean },
        ) => {
          addAdEventListener: (type: string, cb: (e?: unknown) => void) => () => void;
          load: () => void;
          show: () => void;
        };
      };
      AdEventType: { LOADED: string; CLOSED: string; ERROR: string };
      TestIds: { INTERSTITIAL: string };
    };

    const ad = InterstitialAd.createForAdRequest(TestIds.INTERSTITIAL, {
      requestNonPersonalizedAdsOnly: true,
    });

    let removeLoaded: (() => void) | undefined;
    let removeError: (() => void) | undefined;

    removeError = ad.addAdEventListener(AdEventType.ERROR, () => {
      removeLoaded?.();
      removeError?.();
      setLoading(false);
    });

    removeLoaded = ad.addAdEventListener(AdEventType.LOADED, () => {
      removeLoaded?.();
      removeError?.();
      ad.show();
      setLoading(false);
    });

    ad.load();
  }, []);

  if (Platform.OS === 'web') return null;

  return (
    <View style={interstitialStyles.row}>
      <Pressable
        style={({ pressed }) => [interstitialStyles.btn, pressed && interstitialStyles.btnPressed]}
        onPress={onPress}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={interstitialStyles.btnText}>전면 광고 테스트 (Interstitial)</Text>
        )}
      </Pressable>
    </View>
  );
}

const interstitialStyles = StyleSheet.create({
  row: { paddingHorizontal: 16, paddingVertical: 8 },
  btn: {
    backgroundColor: '#2563eb',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  btnPressed: { opacity: 0.9 },
  btnText: { color: '#fff', fontWeight: '600' },
});
