import { ActivityIndicator, Image, Pressable, SafeAreaView, StyleSheet, Text, View } from 'react-native';
import { SEMI } from '../theme/semiDarkTheme';
import { ScreenHeaderWithBack } from '../components/ScreenHeaderWithBack';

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
}: UserAccountScreenProps) {
  const busy = isGoogleSigningIn || isAuthBootstrapping;

  return (
    <SafeAreaView style={styles.safe}>
      <ScreenHeaderWithBack onBack={onBack} title="계정" subtitle="로그인 및 프로필" />
      <View style={styles.body}>
        <View style={styles.card}>
          {!!avatarUrl && (
            <Image source={{ uri: avatarUrl }} style={styles.avatar} accessibilityIgnoresInvertColors />
          )}
          <Text style={styles.name}>{displayName || '게스트'}</Text>
          <Text style={styles.email}>{emailLine}</Text>
          {!isLoggedIn ? (
            <Pressable
              onPress={onPressGoogle}
              disabled={busy}
              style={[styles.primaryBtn, busy && styles.btnDisabled]}
            >
              {isGoogleSigningIn ? (
                <ActivityIndicator color={SEMI.onHeader} />
              ) : (
                <Text style={styles.primaryBtnText}>Google로 로그인</Text>
              )}
            </Pressable>
          ) : (
            <Pressable onPress={onPressLogout} style={styles.logoutBtn}>
              <Text style={styles.logoutText}>로그아웃</Text>
            </Pressable>
          )}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: SEMI.bodyBg },
  body: { flex: 1, paddingHorizontal: 16, paddingTop: 12 },
  card: {
    backgroundColor: SEMI.cardBg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: SEMI.cardBorder,
    padding: 20,
    alignItems: 'center',
  },
  avatar: { width: 72, height: 72, borderRadius: 36, marginBottom: 12 },
  name: { fontSize: 20, fontWeight: '800', color: SEMI.bodyText },
  email: { fontSize: 14, color: SEMI.bodyMuted, marginTop: 6, marginBottom: 20 },
  primaryBtn: {
    backgroundColor: '#1a73e8',
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 12,
    minWidth: 200,
    alignItems: 'center',
  },
  primaryBtnText: { color: SEMI.onHeader, fontWeight: '800' },
  btnDisabled: { opacity: 0.6 },
  logoutBtn: {
    borderWidth: 1,
    borderColor: SEMI.luckRed,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 12,
  },
  logoutText: { color: SEMI.luckRed, fontWeight: '800' },
});
