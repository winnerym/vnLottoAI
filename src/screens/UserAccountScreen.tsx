import { useMemo, useRef } from 'react';
import {
  Animated,
  Image,
  SafeAreaView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { AppHeaderBrand, getAppHeaderScrollContentPaddingTop } from '../components/AppHeaderBrand';
import { CollapsibleStickyBar } from '../components/CollapsibleScrollHeader';
import { GlassButton } from '../components/GlassButton';
import { GlassCard } from '../components/ui/GlassCard';
import { ACCOUNT_SCREEN_CHROME } from '../navigation/resultScreenChrome';
import { appStyles } from '../styles/appStyles';
import { SEMI } from '../theme/semiDarkTheme';

export type UserAccountScreenProps = {
  onBack: () => void;
  isLoggedIn: boolean;
  displayName: string;
  emailLine: string;
  avatarUrl?: string | null;
  onPressLogout: () => void;
  onPressGoogle: () => void;
  isGoogleSigningIn: boolean;
  isAuthBootstrapping: boolean;
  onMainScroll?: (e: NativeSyntheticEvent<NativeScrollEvent>) => void;
};

export function UserAccountScreen({
  onBack,
  isLoggedIn,
  displayName,
  emailLine,
  avatarUrl,
  onPressLogout,
  onPressGoogle,
  isGoogleSigningIn,
  isAuthBootstrapping,
  onMainScroll,
}: UserAccountScreenProps) {
  const { height: windowHeight } = useWindowDimensions();
  const busy = isGoogleSigningIn || isAuthBootstrapping;
  const scrollY = useRef(new Animated.Value(0)).current;
  const onScroll = useMemo(
    () =>
      Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], {
        useNativeDriver: false,
        listener: onMainScroll,
      }),
    [onMainScroll, scrollY],
  );

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="light" />
      <View style={styles.shell}>
        <View style={appStyles.appHeaderFixedWrap} pointerEvents="box-none">
          <AppHeaderBrand showBranding={false} resultTopShade />
        </View>
        <CollapsibleStickyBar
          scrollY={scrollY}
          title={ACCOUNT_SCREEN_CHROME.screenTitle}
          onBackPress={onBack}
          backAccessibilityLabel="결과 화면으로 돌아가기"
          centerTitle={ACCOUNT_SCREEN_CHROME.centerTitle}
          stickyBgMaxOpacity={ACCOUNT_SCREEN_CHROME.stickyBgMaxOpacity}
          fixedTopTitle={ACCOUNT_SCREEN_CHROME.fixedTopTitle}
        />
        <Animated.ScrollView
          style={[appStyles.mainScroll, appStyles.collapsibleScreenScrollHost]}
          keyboardShouldPersistTaps="handled"
          onScroll={onScroll}
          scrollEventThrottle={16}
          contentContainerStyle={[
            appStyles.collapsibleScreenScrollContent,
            { paddingTop: getAppHeaderScrollContentPaddingTop(windowHeight) },
          ]}
        >
          <View style={styles.body}>
            <GlassCard style={styles.card}>
              {!!avatarUrl && (
                <Image
                  source={{ uri: avatarUrl }}
                  style={styles.avatar}
                  accessibilityIgnoresInvertColors
                />
              )}
              <Text style={styles.name}>{displayName || '게스트'}</Text>
              <Text style={styles.email}>{emailLine}</Text>
              {!isLoggedIn ? (
                <GlassButton
                  label="Google로 로그인"
                  onPress={onPressGoogle}
                  disabled={busy}
                  loading={isGoogleSigningIn}
                  variant="primary"
                  size="lg"
                  fullWidth
                  style={styles.btnBlock}
                />
              ) : (
                <GlassButton
                  label="로그아웃"
                  onPress={onPressLogout}
                  variant="destructive"
                  size="md"
                  fullWidth
                  style={styles.btnBlock}
                />
              )}
            </GlassCard>
          </View>
        </Animated.ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: SEMI.bodyBg },
  shell: { flex: 1, position: 'relative' },
  body: { paddingTop: 0 },
  card: {
    alignItems: 'center',
  },
  avatar: { width: 72, height: 72, borderRadius: 36, marginBottom: 12 },
  name: { fontSize: 20, fontWeight: '800', color: SEMI.bodyText },
  email: { fontSize: 14, color: SEMI.bodyMuted, marginTop: 6, marginBottom: 20 },
  btnBlock: { marginTop: 4 },
});
