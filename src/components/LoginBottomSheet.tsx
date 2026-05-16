import { Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { GlassButton } from './GlassButton';
import { GlassPanel } from './ui/GlassPanel';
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
        <GlassPanel borderRadius={18} style={styles.card}>
            <Text style={styles.title}>로그인</Text>
            {isLoggedIn ? (
              <Text style={styles.email}>{loggedInEmail || '로그인됨'}</Text>
            ) : (
              <Text style={styles.hint}>Google 계정으로 로그인할 수 있어요.</Text>
            )}
            <GlassButton
              label="Google로 계속하기"
              onPress={onPressGoogle}
              disabled={busy}
              loading={isGoogleSigningIn}
              variant="primary"
              size="lg"
              fullWidth
              style={styles.btnSpacing}
            />
            <GlassButton
              label="Apple (준비 중)"
              onPress={onPressApple}
              variant="ghost"
              fullWidth
              style={styles.btnSpacing}
            />
            <GlassButton
              label="Zalo (준비 중)"
              onPress={onPressZalo}
              variant="ghost"
              fullWidth
              style={styles.btnSpacing}
            />
            <GlassButton label="닫기" onPress={onClose} variant="soft" fullWidth />
        </GlassPanel>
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
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 28,
    borderBottomWidth: 0,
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
  btnSpacing: {
    marginBottom: 10,
    alignSelf: 'stretch',
  },
});
