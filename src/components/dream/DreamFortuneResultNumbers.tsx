import { Animated, StyleSheet, Text, View } from 'react-native';
import type { LuckyNumberResponse } from '../../lib/dreamFortune';
import { dreamRevealTotal, inferLotteryKind } from '../../lib/dreamFortune';
import { SEMI, semiCardShadow } from '../../theme/semiDarkTheme';

type Props = {
  luckyResult: LuckyNumberResponse;
  revealedLuckyCount: number;
  luckyBallAnimations: Animated.Value[];
  luckyGlowAnimation: Animated.Value;
};

export function DreamFortuneResultNumbers({
  luckyResult,
  revealedLuckyCount,
  luckyBallAnimations,
  luckyGlowAnimation,
}: Props) {
  const kind = luckyResult.lotteryKind ?? inferLotteryKind(luckyResult);
  const totalReveal = dreamRevealTotal(luckyResult);

  if (kind === 'traditional') {
    const full = luckyResult.traditionalNumber || '------';
    const shown = full.slice(0, Math.min(revealedLuckyCount, 6));
    const rest = '•'.repeat(Math.max(0, 6 - shown.length));
    return (
      <View style={styles.tradWrap}>
        <View style={styles.tradTicket}>
          <Text style={styles.tradTicketLabel}>전통 6자리 / So truyen thong</Text>
          <Text style={styles.tradDigits}>
            {shown}
            <Text style={styles.tradPlaceholder}>{rest}</Text>
          </Text>
        </View>
      </View>
    );
  }

  if (kind === 'max3dpro') {
    const sets = luckyResult.max3dSets || ['---', '---', '---'];
    const nShow = Math.min(revealedLuckyCount, 3);
    return (
      <View style={styles.max3dRow}>
        {sets.slice(0, 3).map((s, idx) => {
          const visible = idx < nShow;
          return (
            <View key={`m3-${idx}`} style={[styles.max3dTicket, visible ? styles.max3dTicketOn : styles.max3dTicketOff]}>
              <Text style={styles.max3dTicketTag}>Dự đoán {idx + 1}</Text>
              <Text style={styles.max3dDigits}>{visible ? s : '•••'}</Text>
            </View>
          );
        })}
      </View>
    );
  }

  const nums = luckyResult.numbers || [];
  const count = kind === 'keno' ? 10 : 6;
  const pad2 = kind !== 'keno';

  return (
    <View style={styles.ballOuter}>
      <View style={[styles.ballRow, kind === 'keno' && styles.ballRowKeno]}>
        {nums.slice(0, Math.min(revealedLuckyCount, count)).map((num, index) => {
          const label = pad2 ? String(num).padStart(2, '0') : String(num);
          const anim = luckyBallAnimations[index] ?? luckyBallAnimations[0];
          const isKeno = kind === 'keno';
          return (
            <Animated.View
              key={`lucky-${kind}-${num}-${index}`}
              style={[
                isKeno ? styles.kenoBall : styles.goldBall,
                {
                  opacity: anim,
                  transform: [
                    {
                      translateY: anim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [22, 0],
                      }),
                    },
                    {
                      scale: anim.interpolate({
                        inputRange: [0, 0.92, 1],
                        outputRange: [0.45, 1.12, 1],
                      }),
                    },
                    {
                      rotate: anim.interpolate({
                        inputRange: [0, 0.75, 1],
                        outputRange: ['2160deg', '120deg', '0deg'],
                      }),
                    },
                  ],
                },
              ]}
            >
              <Animated.View
                pointerEvents="none"
                style={[
                  styles.goldBallGlow,
                  {
                    opacity: luckyGlowAnimation.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0.25, 0.7],
                    }),
                    transform: [
                      {
                        scale: luckyGlowAnimation.interpolate({
                          inputRange: [0, 1],
                          outputRange: [0.85, 1.2],
                        }),
                      },
                    ],
                  },
                ]}
              />
              <View style={styles.goldBallSheen} />
              <Text style={styles.goldBallText}>{label}</Text>
            </Animated.View>
          );
        })}
      </View>
      {kind === 'keno' ? (
        <Text style={styles.subCaption}>Keno — 1~80 중 10수 (오름차순)</Text>
      ) : (
        <Text style={styles.subCaption}>
          {kind === 'power655' ? 'Power 6/55' : 'Mega 6/45'} — {totalReveal}개 번호
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  tradWrap: { alignItems: 'center' },
  tradTicket: {
    width: '100%',
    borderWidth: 2,
    borderColor: SEMI.gold,
    borderRadius: 14,
    paddingVertical: 20,
    paddingHorizontal: 16,
    backgroundColor: SEMI.cardBg,
    ...semiCardShadow,
  },
  tradTicketLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: SEMI.goldTextOnWhite,
    marginBottom: 8,
    letterSpacing: 0.2,
  },
  tradDigits: { fontSize: 32, fontWeight: '900', letterSpacing: 4, color: SEMI.gold },
  tradPlaceholder: { color: SEMI.bodyMuted },
  max3dRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'space-between' },
  max3dTicket: {
    flex: 1,
    minWidth: 88,
    borderRadius: 10,
    borderWidth: 2,
    paddingVertical: 14,
    paddingHorizontal: 8,
    alignItems: 'center',
  },
  max3dTicketOn: { borderColor: SEMI.gold, backgroundColor: SEMI.cardBg, ...semiCardShadow },
  max3dTicketOff: { borderColor: SEMI.cardBorder, backgroundColor: '#f3f4f6' },
  max3dTicketTag: { fontSize: 10, fontWeight: '800', color: SEMI.bodyMuted, marginBottom: 6 },
  max3dDigits: { fontSize: 26, fontWeight: '900', letterSpacing: 2, color: SEMI.gold },
  ballOuter: { gap: 8 },
  ballRow: {
    flexDirection: 'row',
    flexWrap: 'nowrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    gap: 6,
  },
  ballRowKeno: { flexWrap: 'wrap', rowGap: 10 },
  goldBall: {
    flex: 1,
    minWidth: 40,
    maxWidth: 58,
    aspectRatio: 1,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: SEMI.goldStrong,
    backgroundColor: SEMI.goldStrong,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    shadowColor: SEMI.shadowColor,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
  },
  kenoBall: {
    width: '18%',
    maxWidth: 48,
    aspectRatio: 1,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: SEMI.goldStrong,
    backgroundColor: SEMI.goldStrong,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
    overflow: 'hidden',
    shadowColor: SEMI.shadowColor,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.18,
    shadowRadius: 6,
    elevation: 4,
  },
  goldBallGlow: {
    position: 'absolute',
    width: '88%',
    height: '88%',
    borderRadius: 999,
    backgroundColor: SEMI.gold,
  },
  goldBallSheen: {
    position: 'absolute',
    top: '10%',
    left: '16%',
    width: '42%',
    height: '26%',
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.38)',
  },
  goldBallText: {
    fontSize: 16,
    fontWeight: '900',
    color: '#1a0a02',
    zIndex: 2,
    textShadowColor: 'rgba(255,220,150,0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  subCaption: {
    fontSize: 12,
    fontWeight: '700',
    color: SEMI.bodyMuted,
    textAlign: 'center',
    letterSpacing: 0.15,
    lineHeight: 18,
  },
});
