import { EvilIcons, Foundation } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BUTTON_GRADIENT, BUTTON_GRADIENT_TEXT } from '../theme/buttonGradient';
import { SEMI, semiBottomTabBarShadow } from '../theme/semiDarkTheme';

export const resultBottomTabBarChromeStyles = StyleSheet.create({
  shell: {
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
});

type TabKey = 'home' | 'dream' | 'user';

function TabBarIcon({ tab, color }: { tab: TabKey; color: string }) {
  if (tab === 'home') {
    return <Foundation name="results" size={22} color={color} />;
  }
  if (tab === 'user') {
    return <EvilIcons name="user" size={26} color={color} />;
  }
  return null;
}

type Props = {
  activeTab: TabKey;
  onPressHome: () => void;
  onPressDream: () => void;
  onPressUser: () => void;
};

export function ResultBottomTabBar({
  activeTab,
  onPressHome,
  onPressDream,
  onPressUser,
}: Props) {
  const TabBtn = ({
    id,
    label,
    onPress,
  }: {
    id: TabKey;
    label: string;
    onPress: () => void;
  }) => {
    const active = activeTab === id;
    const iconColor = active ? BUTTON_GRADIENT_TEXT.onGradient : SEMI.bodyMuted;
    const content = (
      <View style={styles.tabInner}>
        <TabBarIcon tab={id} color={iconColor} />
        <Text
          style={[styles.tabText, active && styles.tabTextActive]}
          numberOfLines={1}
        >
          {label}
        </Text>
      </View>
    );
    return (
      <Pressable
        onPress={onPress}
        style={[styles.tab, active && styles.tabActiveShell]}
        accessibilityRole="button"
        accessibilityState={{ selected: active }}
        accessibilityLabel={label}
      >
        {active ? (
          <LinearGradient
            colors={[...BUTTON_GRADIENT.active]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.tabActiveGradient}
          >
            {content}
          </LinearGradient>
        ) : (
          content
        )}
      </Pressable>
    );
  };

  return (
    <View style={styles.bar} accessibilityRole="tablist">
      <TabBtn id="home" label="결과" onPress={onPressHome} />
      <TabBtn id="dream" label="꿈" onPress={onPressDream} />
      <TabBtn id="user" label="계정" onPress={onPressUser} />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    backgroundColor: SEMI.cardBg,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: SEMI.cardBorderStrong,
    paddingHorizontal: 8,
    paddingVertical: 8,
    ...semiBottomTabBarShadow,
  },
  tab: {
    flex: 1,
    minWidth: 0,
    paddingVertical: 10,
    paddingHorizontal: 4,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  tabActiveShell: {
    overflow: 'hidden',
    paddingVertical: 0,
    paddingHorizontal: 0,
  },
  tabActiveGradient: {
    width: '100%',
    paddingVertical: 8,
    paddingHorizontal: 4,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabInner: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    minHeight: 40,
  },
  tabText: {
    fontSize: 11,
    fontWeight: '700',
    color: SEMI.bodyMuted,
    textAlign: 'center',
  },
  tabTextActive: {
    color: BUTTON_GRADIENT_TEXT.onGradient,
  },
});
