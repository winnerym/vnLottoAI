import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SEMI } from '../theme/semiDarkTheme';

export type LoginBottomSheetProps = {
  visible: boolean;
  onClose: () => void;
  onPressGoogle: () => void;
  onPressApple: () => void;
  onPressZalo: () => void;
  isGoogleSigningIn: boolean;
  isAuthBootstrapping: boolean;
  isLoggedIn: boolean;
  loggedInEmail: string;
};

export function LoginBottomSheet({
  visible,
  onClose,
  onPressGoogle,
  onPressApple,
  onPressZalo,
  isGoogleSigningIn,
  isAuthBootstrapping,
  isLoggedIn,
  loggedInEmail,
}: LoginBottomSheetProps) {
  const busy = isGoogleSigningIn || isAuthBootstrapping;

  return (
    <Modal
      transparent
      animationType={Platform.OS === 'web' ? 'fade' : 'slide'}
      visible={visible}
      onRequestClose={onClose}
    >
      <View style={styles.root}>
        <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="닫기" />
        <View style={styles.card}>
          <Text style={styles.title}>로그인</Text>
          {isLoggedIn ? (
            <Text style={styles.email}>{loggedInEmail || '로그인됨'}</Text>
          ) : (
            <Text style={styles.hint}>Google 계정으로 로그인할 수 있어요.</Text>
          )}
          <Pressable
            onPress={onPressGoogle}
            disabled={busy}
            style={[styles.btn, styles.btnGoogle, busy && styles.btnDisabled]}
          >
            {isGoogleSigningIn ? (
              <ActivityIndicator color={SEMI.onHeader} />
            ) : (
              <Text style={styles.btnGoogleText}>Google로 계속하기</Text>
            )}
          </Pressable>
          <Pressable onPress={onPressApple} style={[styles.btn, styles.btnGhost]}>
            <Text style={styles.btnGhostText}>Apple (준비 중)</Text>
          </Pressable>
          <Pressable onPress={onPressZalo} style={[styles.btn, styles.btnGhost]}>
            <Text style={styles.btnGhostText}>Zalo (준비 중)</Text>
          </Pressable>
          <Pressable onPress={onClose} style={styles.close}>
            <Text style={styles.closeText}>닫기</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
  },
  card: {
    backgroundColor: SEMI.cardBg,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 28,
    borderWidth: 1,
    borderColor: SEMI.cardBorderStrong,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: SEMI.bodyText,
    marginBottom: 8,
  },
  hint: {
    fontSize: 14,
    color: SEMI.bodyMuted,
    marginBottom: 16,
  },
  email: {
    fontSize: 14,
    fontWeight: '600',
    color: SEMI.bodyText,
    marginBottom: 16,
  },
  btn: {
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  btnDisabled: { opacity: 0.6 },
  btnGoogle: {
    backgroundColor: '#1a73e8',
  },
  btnGoogleText: {
    color: SEMI.onHeader,
    fontWeight: '800',
    fontSize: 15,
  },
  btnGhost: {
    borderWidth: 1,
    borderColor: SEMI.cardBorderStrong,
    backgroundColor: '#f9fafb',
  },
  btnGhostText: {
    color: SEMI.bodyMuted,
    fontWeight: '700',
  },
  close: {
    marginTop: 8,
    alignSelf: 'center',
    paddingVertical: 10,
    paddingHorizontal: 20,
  },
  closeText: {
    color: SEMI.bodyMuted,
    fontWeight: '700',
  },
});
