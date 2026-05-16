import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { MYSTIC } from '../theme/mysticTheme';

/** 깊은 네이비 + 은은한 중심 글로우 + 미세 별가루 — 터치 통과 */
export function MysticStarfieldBackground() {
  const stars = useMemo(
    () =>
      Array.from({ length: 80 }, (_, i) => {
        const row = Math.floor(i / 10);
        const col = i % 10;
        const jitter = ((i * 17) % 7) - 3;
        return {
          key: i,
          top: `${row * 10 + 3 + ((i * 3) % 4)}%` as const,
          left: `${col * 10 + 2 + jitter}%` as const,
          size: 1 + (i % 3),
          opacity: 0.1 + ((i * 13) % 9) / 100,
          cyan: i % 4 === 0,
        };
      }),
    [],
  );

  return (
    <View style={styles.root} pointerEvents="none">
      <View style={styles.radialBloom} />
      {stars.map((s) => (
        <View
          key={s.key}
          style={[
            styles.star,
            {
              top: s.top,
              left: s.left,
              width: s.size,
              height: s.size,
              opacity: s.opacity,
              backgroundColor: s.cyan ? MYSTIC.starCyan : MYSTIC.star,
            },
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: MYSTIC.bgNavyDeep,
  },
  radialBloom: {
    position: 'absolute',
    top: '6%',
    alignSelf: 'center',
    width: '118%',
    marginLeft: '-9%',
    height: '52%',
    borderRadius: 9999,
    backgroundColor: MYSTIC.bgRadialCenter,
    opacity: 0.38,
  },
  star: {
    position: 'absolute',
    borderRadius: 99,
  },
});
