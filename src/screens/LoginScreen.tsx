import { Alert, SafeAreaView, ScrollView, StyleSheet, Text } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { GlassButton } from '../components/GlassButton';
import { GlassPanel } from '../components/ui/GlassPanel';
import { ScreenHeaderWithBack } from '../components/ScreenHeaderWithBack';
import { glassFieldStyles } from '../theme/glassField';
import { SEMI } from '../theme/semiDarkTheme';

export type LoginProvidersPanelProps = {
  onPressGoogle: () => void;
  onPressApple: () => void;
  onPressZalo: () => void;
  isGoogleSigningIn: boolean;
  isAuthBootstrapping: boolean;
  isLoggedIn?: boolean;
  loggedInEmail?: string;
};

/** 바텀시트·전체 화면 공통 — SNS 버튼 영역 */
export function LoginProvidersPanel({
  onPressGoogle,
  onPressApple,
  onPressZalo,
  isGoogleSigningIn,
  isAuthBootstrapping,
  isLoggedIn = false,
  loggedInEmail = '',
}: LoginProvidersPanelProps) {
  const busy = isGoogleSigningIn || isAuthBootstrapping;

  return (
    <>
      <Text style={styles.subtitle}>꿈 해몽 번호 추천을 이용하려면 로그인해 주세요.</Text>

      <GlassPanel style={styles.card}>
        <GlassButton
          label="Google로 계속하기"
          onPress={onPressGoogle}
          disabled={busy}
          loading={isGoogleSigningIn}
          variant="primary"
          size="lg"
          fullWidth
          style={styles.providerSpacing}
        />
        <GlassButton
          label="Apple로 계속하기"
          onPress={onPressApple}
          variant="ghost"
          fullWidth
          style={styles.providerSpacing}
          textStyle={styles.providerGhostText}
        />
        <GlassButton
          label="Zalo로 계속하기"
          onPress={onPressZalo}
          variant="ghost"
          fullWidth
          textStyle={styles.providerGhostText}
        />
      </GlassPanel>

      <Text style={styles.hint}>Apple·Zalo 연동은 곧 제공될 예정입니다.</Text>

      {isLoggedIn && (
        <GlassPanel style={styles.authStatusCard}>
          <Text style={styles.authStatusTitle}>Google 로그인됨</Text>
          {!!loggedInEmail && <Text style={styles.authStatusEmail}>{loggedInEmail}</Text>}
        </GlassPanel>
      )}
    </>
  );
}

export type LoginScreenProps = LoginProvidersPanelProps & {
  onBack: () => void;
};

/** (레거시) 전체 화면 로그인 — 앱에서는 `LoginBottomSheet` 사용 */
export function LoginScreen({
  onPressGoogle,
  onPressApple,
  onPressZalo,
  onBack,
  isGoogleSigningIn,
  isAuthBootstrapping,
  isLoggedIn = false,
  loggedInEmail = '',
}: LoginScreenProps) {
  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />
      <ScreenHeaderWithBack
        onBack={onBack}
        title="로그인 / Dang nhap"
        accessibilityLabel="결과 화면으로 돌아가기"
      />
      <ScrollView contentContainerStyle={styles.container}>
        <LoginProvidersPanel
          onPressGoogle={onPressGoogle}
          onPressApple={onPressApple}
          onPressZalo={onPressZalo}
          isGoogleSigningIn={isGoogleSigningIn}
          isAuthBootstrapping={isAuthBootstrapping}
          isLoggedIn={isLoggedIn}
          loggedInEmail={loggedInEmail}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

export function loginComingSoonApple() {
  Alert.alert('준비 중', 'Apple 로그인은 곧 제공됩니다.');
}

export function loginComingSoonZalo() {
  Alert.alert('준비 중', 'Zalo 로그인은 곧 제공됩니다.');
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: SEMI.bodyBg,
  },
  container: {
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 40,
    gap: 16,
  },
  subtitle: {
    color: SEMI.bodyMuted,
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
  },
  card: {
    marginTop: 8,
    padding: 18,
    gap: 12,
  },
  providerSpacing: {
    marginBottom: 10,
    alignSelf: 'stretch',
  },
  providerGhostText: {
    color: SEMI.bodyText,
  },
  hint: {
    color: SEMI.bodyMuted,
    fontSize: 12,
    textAlign: 'center',
    marginTop: 4,
  },
  authStatusCard: {
    marginTop: 8,
    ...glassFieldStyles.rowField,
    gap: 2,
  },
  authStatusTitle: {
    color: SEMI.goldTextOnWhite,
    fontSize: 12,
    fontWeight: '800',
  },
  authStatusEmail: {
    color: SEMI.bodyText,
    fontSize: 13,
    fontWeight: '700',
  },
});
