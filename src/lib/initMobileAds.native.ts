/**
 * 앱 기동 시 한 번 호출. Expo에서는 app.json의 react-native-google-mobile-ads 플러그인으로
 * Android/iOS 앱 ID가 네이티브에 주입됩니다.
 */
export async function initMobileAds(): Promise<void> {
  const mobileAds = require('react-native-google-mobile-ads').default as () => {
    setRequestConfiguration: (config: {
      testDeviceIdentifiers?: string[];
    }) => Promise<void>;
    initialize: () => Promise<unknown>;
  };

  await mobileAds().setRequestConfiguration({
    testDeviceIdentifiers: ['EMULATOR'],
  });
  await mobileAds().initialize();
}
