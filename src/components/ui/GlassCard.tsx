import type { ReactNode } from 'react';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { GlassPanel } from './GlassPanel';

type Props = {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  padded?: boolean;
};

/** GlassPanel + 복권결과 섹션과 동일 내부 패딩 */
export function GlassCard({ children, style, padded = true }: Props) {
  return (
    <GlassPanel style={[padded && styles.pad, style]}>
      {children}
    </GlassPanel>
  );
}

const styles = StyleSheet.create({
  pad: {
    paddingVertical: 16,
    paddingHorizontal: 16,
    gap: 12,
  },
});
