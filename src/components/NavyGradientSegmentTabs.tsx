import { StyleSheet, Text, View } from 'react-native';
import { SEMI } from '../theme/semiDarkTheme';
import {
  GoldGradientSurface,
  goldGradientActiveTextStyle,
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

/** 가로 세그먼트 탭(상금 표시 모드 등) — 선택 탭 네이비 그라데이션 */
export function NavyGradientSegmentTabs({ tabs, value, onChange }: Props) {
  return (
    <View style={styles.row} accessibilityRole="tablist">
      {tabs.map((tab) => {
        const active = value === tab.key;
        return (
          <GoldGradientSurface
            key={tab.key}
            active={active}
            onPress={() => onChange(tab.key)}
            borderRadius={0}
            paddingVertical={10}
            paddingHorizontal={4}
            contentAlign="center"
            style={styles.tabCell}
            accessibilityRole="tab"
            accessibilityLabel={tab.accessibilityLabel ?? tab.label}
            accessibilityState={{ selected: active }}
          >
            <Text
              style={[styles.tabText, active && styles.tabTextActive, active && goldGradientActiveTextStyle()]}
              numberOfLines={1}
            >
              {tab.label}
            </Text>
          </GoldGradientSurface>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    marginTop: 12,
    borderRadius: 10,
    overflow: 'hidden',
    borderWidth: 0,
  },
  tabCell: {
    flex: 1,
    minWidth: 0,
  },
  tabText: {
    color: SEMI.bodyText,
    fontWeight: '800',
    fontSize: 13,
    textAlign: 'center',
  },
  tabTextActive: {},
});
