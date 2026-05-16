import { BlurView } from 'expo-blur';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { GLASS_BUTTON } from '../theme/glassButton';
import { GLASS_PANEL, glassWebBackdropStyle } from '../theme/glassPanel';
import {
  glassChipActiveTextStyle,
  glassChipIdleTextStyle,
} from './GoldGradientSurface';

export type NavySegmentTab = {
  key: string;
  label: string;
  accessibilityLabel?: string;
};

type Props = {
  tabs: NavySegmentTab[];
  value: string;
  onChange: (key: string) => void;
};

/** 연결형 세그먼트 — 트랙(움푹) + 선택 pill이 떠 보이도록 대비 */
export function NavyGradientSegmentTabs({ tabs, value, onChange }: Props) {
  return (
    <View style={styles.track} accessibilityRole="tablist">
      {Platform.OS !== 'web' ? (
        <BlurView
          intensity={GLASS_PANEL.blurIntensity}
          tint="light"
          style={StyleSheet.absoluteFillObject}
          pointerEvents="none"
        />
      ) : null}
      {tabs.map((tab, index) => {
        const active = value === tab.key;
        const isFirst = index === 0;
        const isLast = index === tabs.length - 1;
        return (
          <Pressable
            key={tab.key}
            onPress={() => onChange(tab.key)}
            accessibilityRole="tab"
            accessibilityLabel={tab.accessibilityLabel ?? tab.label}
            accessibilityState={{ selected: active }}
            style={({ pressed }) => [
              styles.segment,
              !active && styles.segmentIdle,
              active && styles.segmentActive,
              active && isFirst && styles.segmentActiveFirst,
              active && isLast && styles.segmentActiveLast,
              pressed && styles.segmentPressed,
            ]}
          >
            <Text
              style={[
                styles.tabText,
                active ? glassChipActiveTextStyle() : glassChipIdleTextStyle(),
                active ? styles.tabTextActive : styles.tabTextIdle,
              ]}
              numberOfLines={1}
            >
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const TRACK_RADIUS = 16;
const SEGMENT_INSET = 3;

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    marginTop: 12,
    borderRadius: TRACK_RADIUS,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth + 0.5,
    borderColor: GLASS_BUTTON.border,
    padding: SEGMENT_INSET,
    position: 'relative',
    backgroundColor: GLASS_BUTTON.segmentTrackBg,
    ...Platform.select({
      web: glassWebBackdropStyle,
      default: {},
    }),
  },
  segment: {
    flex: 1,
    minWidth: 0,
    paddingVertical: 10,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: TRACK_RADIUS - SEGMENT_INSET,
  },
  segmentIdle: {
    backgroundColor: 'transparent',
    borderWidth: 0,
  },
  segmentActive: {
    backgroundColor: GLASS_BUTTON.segmentActiveBg,
    borderWidth: 1,
    borderColor: GLASS_BUTTON.segmentActiveBorder,
    ...Platform.select({
      ios: {
        shadowColor: GLASS_BUTTON.accent,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.22,
        shadowRadius: 8,
      },
      android: { elevation: 3 },
      web: {
        boxShadow: '0 2px 10px rgba(14, 165, 233, 0.18)',
      },
      default: {},
    }),
  },
  segmentActiveFirst: {
    borderTopLeftRadius: TRACK_RADIUS - SEGMENT_INSET,
    borderBottomLeftRadius: TRACK_RADIUS - SEGMENT_INSET,
  },
  segmentActiveLast: {
    borderTopRightRadius: TRACK_RADIUS - SEGMENT_INSET,
    borderBottomRightRadius: TRACK_RADIUS - SEGMENT_INSET,
  },
  segmentPressed: {
    opacity: 0.92,
    transform: [{ scale: 0.985 }],
  },
  tabText: {
    fontSize: 13,
    textAlign: 'center',
  },
  tabTextIdle: {
    opacity: 0.88,
  },
  tabTextActive: {
    opacity: 1,
  },
});
