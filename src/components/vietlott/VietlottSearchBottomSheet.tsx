import { useEffect, useRef } from 'react';
import {
  ActivityIndicator,
  Animated,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { GLASS_PANEL, glassWebBackdropStyle } from '../../theme/glassPanel';
import { MODERN_SPACE } from '../../theme/modernLayout';
import { SEMI } from '../../theme/semiDarkTheme';
import { VIETLOTT_SEARCH } from '../../theme/vietlottSearchTheme';
import type { VietlottSearchPayload } from '../../lib/vietlottSearchConfig';
import { VietlottUnifiedSearch } from './VietlottUnifiedSearch';

const NEON = '#5eead4';

type Props = {
  visible: boolean;
  searching: boolean;
  resultMessage: string | null;
  resultOk: boolean | null;
  initialGame?: VietlottSearchPayload['game'];
  onClose: () => void;
  onSearch: (payload: VietlottSearchPayload) => void;
};

export function VietlottSearchBottomSheet({
  visible,
  searching,
  resultMessage,
  resultOk,
  initialGame = 'mega645',
  onClose,
  onSearch,
}: Props) {
  const { height: windowHeight } = useWindowDimensions();
  const sheetHeight = Math.round(windowHeight * 0.92);
  const slideY = useRef(new Animated.Value(sheetHeight)).current;

  useEffect(() => {
    if (!visible) {
      slideY.setValue(sheetHeight);
      return;
    }
    slideY.setValue(sheetHeight);
    Animated.spring(slideY, {
      toValue: 0,
      useNativeDriver: true,
      friction: 9,
      tension: 68,
    }).start();
  }, [visible, sheetHeight, slideY]);

  const dismiss = () => {
    Animated.timing(slideY, {
      toValue: sheetHeight,
      duration: 220,
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) onClose();
    });
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={dismiss}
      statusBarTranslucent
    >
      <View style={styles.root}>
        <Pressable
          style={styles.backdrop}
          onPress={dismiss}
          accessibilityRole="button"
          accessibilityLabel="검색 닫기"
        />
        <Animated.View
          style={[styles.sheet, { height: sheetHeight, transform: [{ translateY: slideY }] }]}
        >
          {Platform.OS !== 'web' ? (
            <BlurView intensity={72} tint="light" style={StyleSheet.absoluteFillObject} pointerEvents="none" />
          ) : null}
          <View style={[styles.sheetSurface, Platform.OS === 'web' ? glassWebBackdropStyle : null]}>
            <View style={styles.grabberRail}>
              <View style={styles.grabber} />
            </View>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>추첨식 복권 · 내 번호 맞추기</Text>
              <Pressable
                onPress={dismiss}
                hitSlop={12}
                accessibilityRole="button"
                accessibilityLabel="닫기"
                style={({ pressed }) => [styles.closeBtn, pressed && styles.closeBtnPressed]}
              >
                <Text style={styles.closeBtnText}>닫기</Text>
              </Pressable>
            </View>

            <ScrollView
              style={styles.scroll}
              contentContainerStyle={styles.scrollContent}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator
            >
              <VietlottUnifiedSearch
                key={visible ? initialGame : 'closed'}
                initialGame={initialGame}
                submitDisabled={searching}
                onSearch={onSearch}
              />

              {searching ? (
                <View style={styles.loadingRow}>
                  <ActivityIndicator color={NEON} />
                  <Text style={styles.loadingText}>당첨 결과를 확인하고 있습니다…</Text>
                </View>
              ) : null}

              {resultMessage && !searching ? (
                <View
                  style={[
                    styles.resultBanner,
                    resultOk ? styles.resultBannerOk : styles.resultBannerErr,
                  ]}
                >
                  <Text
                    style={[
                      styles.resultBannerText,
                      resultOk ? styles.resultBannerTextOk : styles.resultBannerTextErr,
                    ]}
                  >
                    {resultMessage}
                  </Text>
                </View>
              ) : null}
            </ScrollView>
          </View>
        </Animated.View>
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
    backgroundColor: 'rgba(0, 8, 24, 0.58)',
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth + 0.5,
    borderBottomWidth: 0,
    borderColor: GLASS_PANEL.border,
  },
  sheetSurface: {
    flex: 1,
    backgroundColor: VIETLOTT_SEARCH.panelBg,
  },
  grabberRail: {
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 4,
  },
  grabber: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(94, 234, 212, 0.55)',
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: MODERN_SPACE.screenX,
    paddingBottom: 8,
    minHeight: 40,
  },
  sheetTitle: {
    color: '#f8fafc',
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: SEMI.letterSpacingTitle,
    flex: 1,
    paddingRight: 8,
  },
  closeBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(94, 234, 212, 0.35)',
  },
  closeBtnPressed: {
    opacity: 0.75,
  },
  closeBtnText: {
    color: NEON,
    fontSize: 14,
    fontWeight: '800',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: MODERN_SPACE.screenX,
    paddingBottom: 28,
    gap: 12,
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 8,
  },
  loadingText: {
    color: VIETLOTT_SEARCH.textMuted,
    fontSize: 13,
    fontWeight: '600',
  },
  resultBanner: {
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  resultBannerOk: {
    backgroundColor: 'rgba(34, 197, 94, 0.12)',
    borderColor: 'rgba(74, 222, 128, 0.45)',
  },
  resultBannerErr: {
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderColor: 'rgba(248, 113, 113, 0.4)',
  },
  resultBannerText: {
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
    lineHeight: 20,
  },
  resultBannerTextOk: {
    color: '#86efac',
  },
  resultBannerTextErr: {
    color: '#fca5a5',
  },
});
