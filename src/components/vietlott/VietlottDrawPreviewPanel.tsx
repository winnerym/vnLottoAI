import { ActivityIndicator, Platform, StyleSheet, Text, View } from 'react-native';
import { isoToDdMmYyyy } from '../../lib/lotteryDateFormat';
import type { VietlottDrawPreview } from '../../lib/vietlottDrawPreview';
import type { PreviewHighlightState } from '../../lib/vietlottDrawPreview';
import { VIETLOTT_SEARCH } from '../../theme/vietlottSearchTheme';
import { LuckRedGradientBall } from '../LuckRedGradientBall';

const NEON = '#5eead4';

type Props = {
  loading: boolean;
  notFound: boolean;
  preview: VietlottDrawPreview | null;
  highlights: PreviewHighlightState;
};

function PreviewBallWrap({
  display,
  highlighted,
  size = 'mega' as const,
}: {
  display: string;
  highlighted: boolean;
  size?: 'mega' | 'mini' | 'digit';
}) {
  return (
    <View style={[styles.ballHost, highlighted && styles.ballHostHit]}>
      <LuckRedGradientBall size={size}>{display}</LuckRedGradientBall>
    </View>
  );
}

export function VietlottDrawPreviewPanel({ loading, notFound, preview, highlights }: Props) {
  if (loading) {
    return (
      <View style={styles.box}>
        <ActivityIndicator color={NEON} />
        <Text style={styles.loadingText}>당첨 번호를 불러오는 중…</Text>
      </View>
    );
  }

  if (notFound) {
    return (
      <View style={[styles.box, styles.boxMuted]}>
        <Text style={styles.notFoundText}>해당 회차의 당첨 정보가 없습니다</Text>
      </View>
    );
  }

  if (!preview) return null;

  const kyLabel = preview.ky ? preview.ky : '-';
  const dateLabel = isoToDdMmYyyy(preview.drawDateIso) || preview.drawDateIso;
  const title =
    preview.ky.trim().length > 0
      ? `제 ${kyLabel}회 당첨 번호`
      : `추첨일 ${dateLabel} 당첨 번호`;

  return (
    <View style={styles.box}>
      <Text style={styles.title}>{title}</Text>
      {preview.ky && dateLabel ? (
        <Text style={styles.sub}>{dateLabel}</Text>
      ) : null}

      {preview.game === 'max3d' || preview.game === 'max3dpro' ? (
        <View style={styles.max3dWrap}>
          <Text style={styles.max3dLabel}>Giải Đặc Biệt</Text>
          <View style={styles.max3dRow}>
            {preview.max3dCells.slice(0, 3).map((d, i) => (
              <PreviewBallWrap
                key={`l-${i}`}
                display={d}
                highlighted={highlights.max3dCellIndices.has(i)}
                size="digit"
              />
            ))}
            <View style={styles.max3dGap} />
            {preview.max3dCells.slice(3, 6).map((d, i) => (
              <PreviewBallWrap
                key={`r-${i}`}
                display={d}
                highlighted={highlights.max3dCellIndices.has(i + 3)}
                size="digit"
              />
            ))}
          </View>
        </View>
      ) : preview.game === 'keno' ? (
        <>
          {(preview.kenoBig || preview.kenoSmall) && (
            <View style={styles.kenoTagRow}>
              {preview.kenoBig ? (
                <View style={styles.kenoTag}>
                  <Text style={styles.kenoTagText}>Big {preview.kenoBig}</Text>
                </View>
              ) : null}
              {preview.kenoSmall ? (
                <View style={[styles.kenoTag, styles.kenoTagSmall]}>
                  <Text style={styles.kenoTagText}>Small {preview.kenoSmall}</Text>
                </View>
              ) : null}
            </View>
          )}
          <View style={styles.kenoGrid}>
            {preview.mainBalls.map((ball) => (
              <PreviewBallWrap
                key={ball.key}
                display={ball.display}
                highlighted={highlights.mainKeys.has(ball.key)}
                size="mini"
              />
            ))}
          </View>
        </>
      ) : (
        <View style={styles.lottoRow}>
          {preview.mainBalls.map((ball) => (
            <PreviewBallWrap
              key={ball.key}
              display={ball.display}
              highlighted={highlights.mainKeys.has(ball.key)}
            />
          ))}
          {preview.bonusBall ? (
            <>
              <Text style={styles.plus}>+</Text>
              <PreviewBallWrap
                display={preview.bonusBall.display}
                highlighted={highlights.bonusHit}
              />
            </>
          ) : null}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: VIETLOTT_SEARCH.border,
    backgroundColor: 'rgba(0, 0, 0, 0.28)',
    paddingVertical: 14,
    paddingHorizontal: 12,
    alignItems: 'center',
    gap: 8,
  },
  boxMuted: {
    borderColor: 'rgba(148, 163, 184, 0.25)',
    backgroundColor: 'rgba(51, 65, 85, 0.25)',
    paddingVertical: 16,
  },
  loadingText: {
    color: VIETLOTT_SEARCH.textMuted,
    fontSize: 13,
    fontWeight: '600',
  },
  notFoundText: {
    color: '#94a3b8',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  title: {
    color: VIETLOTT_SEARCH.text,
    fontSize: 15,
    fontWeight: '800',
    textAlign: 'center',
  },
  sub: {
    color: VIETLOTT_SEARCH.textMuted,
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 4,
  },
  lottoRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  plus: {
    color: VIETLOTT_SEARCH.gold,
    fontSize: 18,
    fontWeight: '900',
    marginHorizontal: 2,
  },
  ballHost: {
    borderRadius: 999,
    padding: 2,
  },
  ballHostHit: {
    borderWidth: 2,
    borderColor: NEON,
    backgroundColor: 'rgba(94, 234, 212, 0.15)',
    ...Platform.select({
      ios: {
        shadowColor: NEON,
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.95,
        shadowRadius: 10,
      },
      android: { elevation: 8 },
      web: {
        boxShadow: `0 0 14px ${NEON}, 0 0 6px rgba(94, 234, 212, 0.6)`,
      } as object,
      default: {},
    }),
  },
  max3dWrap: {
    alignItems: 'center',
    gap: 8,
  },
  max3dLabel: {
    color: VIETLOTT_SEARCH.gold,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  max3dRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  max3dGap: {
    width: 10,
  },
  kenoTagRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 4,
  },
  kenoTag: {
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 8,
    backgroundColor: 'rgba(94, 234, 212, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(94, 234, 212, 0.35)',
  },
  kenoTagSmall: {
    backgroundColor: 'rgba(255, 213, 79, 0.12)',
    borderColor: 'rgba(255, 213, 79, 0.35)',
  },
  kenoTagText: {
    color: VIETLOTT_SEARCH.text,
    fontSize: 11,
    fontWeight: '800',
  },
  kenoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 5,
    maxWidth: '100%',
  },
});
