import { StyleSheet, Text, View } from 'react-native';
import {
  computeTraditionalPrizeClaimDeadline,
  isPrizeClaimDeadlineUrgent,
} from '../lib/traditionalPrizeClaimDeadline';

type Props = {
  drawDate: string;
};

export function PrizeClaimDeadlineBadge({ drawDate }: Props) {
  const status = computeTraditionalPrizeClaimDeadline(drawDate);
  if (!status) return null;

  if (status.kind === 'expired') {
    return (
      <View style={[styles.badge, styles.badgeExpired]} accessibilityRole="text">
        <Text style={[styles.badgeText, styles.badgeTextExpired]}>
          유효기간 만료 (수령 기간 30일 초과)
        </Text>
      </View>
    );
  }

  const urgent = isPrizeClaimDeadlineUrgent(status.daysRemaining);
  return (
    <View
      style={[styles.badge, urgent ? styles.badgeUrgent : styles.badgeStable]}
      accessibilityRole="text"
    >
      <Text style={[styles.badgeText, urgent ? styles.badgeTextUrgent : styles.badgeTextStable]}>
        수령 마감일까지 D-{status.daysRemaining} ({status.deadlineIso} 마감)
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    maxWidth: '100%',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 10,
  },
  badgeStable: {
    backgroundColor: 'rgba(34, 197, 94, 0.12)',
    borderColor: 'rgba(74, 222, 128, 0.45)',
  },
  badgeUrgent: {
    backgroundColor: 'rgba(239, 68, 68, 0.14)',
    borderColor: 'rgba(248, 113, 113, 0.5)',
  },
  badgeExpired: {
    backgroundColor: 'rgba(100, 116, 139, 0.18)',
    borderColor: 'rgba(148, 163, 184, 0.35)',
  },
  badgeText: {
    fontSize: 13,
    fontWeight: '700',
    lineHeight: 18,
  },
  badgeTextStable: {
    color: '#4ade80',
  },
  badgeTextUrgent: {
    color: '#f87171',
  },
  badgeTextExpired: {
    color: '#94a3b8',
  },
});
