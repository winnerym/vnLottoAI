import { ActivityIndicator, Alert, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { MysticStarfieldBackground } from '../components/MysticStarfieldBackground';
import { ScreenHeaderWithBack } from '../components/ScreenHeaderWithBack';
import { MYSTIC } from '../theme/mysticTheme';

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

      <View style={styles.card}>
        <Pressable
          onPress={onPressGoogle}
          style={[styles.providerButton, styles.googleButton]}
          disabled={busy}
        >
          {busy ? (
            <ActivityIndicator color={MYSTIC.goldBright} />
          ) : (
            <Text style={styles.googleButtonText}>Google로 계속하기</Text>
          )}
        </Pressable>

        <Pressable onPress={onPressApple} style={[styles.providerButton, styles.appleButton]}>
          <Text style={styles.appleButtonText}>Apple로 계속하기</Text>
        </Pressable>

        <Pressable onPress={onPressZalo} style={[styles.providerButton, styles.zaloButton]}>
          <Text style={styles.zaloButtonText}>Zalo로 계속하기</Text>
        </Pressable>
      </View>

      <Text style={styles.hint}>Apple·Zalo 연동은 곧 제공될 예정입니다.</Text>

      {isLoggedIn && (
        <View style={styles.authStatusCard}>
          <Text style={styles.authStatusTitle}>Google 로그인됨</Text>
          {!!loggedInEmail && <Text style={styles.authStatusEmail}>{loggedInEmail}</Text>}
        </View>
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
      <MysticStarfieldBackground />
      <StatusBar style="light" />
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
    backgroundColor: MYSTIC.bg,
  },
  container: {
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 40,
    gap: 16,
  },
  subtitle: {
    color: MYSTIC.textMuted,
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
  },
  card: {
    marginTop: 8,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: MYSTIC.borderGold,
    backgroundColor: MYSTIC.surfaceSoft,
    padding: 18,
    gap: 12,
  },
  providerButton: {
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
  },
  googleButton: {
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    borderWidth: 1,
    borderColor: MYSTIC.borderGold,
  },
  googleButtonText: {
    color: MYSTIC.text,
    fontSize: 16,
    fontWeight: '700',
  },
  appleButton: {
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    borderWidth: 1,
    borderColor: MYSTIC.borderGold,
  },
  appleButtonText: {
    color: MYSTIC.text,
    fontSize: 16,
    fontWeight: '700',
  },
  zaloButton: {
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    borderWidth: 1,
    borderColor: MYSTIC.neonBlue,
  },
  zaloButtonText: {
    color: MYSTIC.text,
    fontSize: 16,
    fontWeight: '700',
  },
  hint: {
    color: MYSTIC.textMuted,
    fontSize: 12,
    textAlign: 'center',
    marginTop: 4,
  },
  authStatusCard: {
    marginTop: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: MYSTIC.borderGold,
    backgroundColor: MYSTIC.surfaceSoft,
    paddingVertical: 10,
    paddingHorizontal: 12,
    gap: 2,
  },
  authStatusTitle: {
    color: MYSTIC.goldBright,
    fontSize: 12,
    fontWeight: '800',
  },
  authStatusEmail: {
    color: MYSTIC.text,
    fontSize: 13,
    fontWeight: '700',
  },
});
