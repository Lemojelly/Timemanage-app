import { useFonts } from 'expo-font';
import { DarkTheme, Tabs, ThemeProvider } from 'expo-router';
import { PlatformPressable } from 'expo-router/react-navigation';
import { StatusBar } from 'expo-status-bar';
import { type ComponentProps } from 'react';
import { ActivityIndicator, Animated, Text } from 'react-native';

import { Button, color, FeedbackOverlay, Page, ui } from '../components/game-ui';
import { PixelGlyph } from '../components/lair-scene';
import { useButtonMotion } from '../components/pixel-pressable';
import { GameProvider, useGame } from '../game/use-game';

const theme = { ...DarkTheme, colors: { ...DarkTheme.colors, background: color.bg, card: color.card, border: color.line } };

function TabButton({ children, onPressIn, onPressOut, ...props }: ComponentProps<typeof PlatformPressable>) {
  const motion = useButtonMotion();
  return (
    <PlatformPressable {...props}
      onPressIn={event => { motion.pressIn(); onPressIn?.(event); }}
      onPressOut={event => { motion.pressOut(); onPressOut?.(event); }}>
      <Animated.View style={[ui.tabFace, motion.style]}>{children}</Animated.View>
    </PlatformPressable>
  );
}

function Navigation() {
  const { game, companion, storageError, retryStorage } = useGame();
  if (!game) {
    return (
      <Page>
        {storageError ? <>
          <Text style={ui.title}>Не удалось открыть сохранение</Text>
          <Button label="Повторить" onPress={retryStorage} />
        </> : <ActivityIndicator color={color.purple} accessibilityLabel="Загрузка сохранения" />}
      </Page>
    );
  }
  return (
    <>
      <Tabs screenOptions={{
        headerShown: false,
        tabBarStyle: { backgroundColor: color.card, borderTopColor: color.trim, borderTopWidth: 2 },
        tabBarLabelStyle: ui.tabLabel,
        tabBarLabelPosition: 'below-icon',
        tabBarActiveBackgroundColor: color.inset,
        tabBarButton: props => <TabButton {...props} />,
        tabBarActiveTintColor: companion.highlight,
        tabBarInactiveTintColor: color.muted,
      }}>
        <Tabs.Screen name="index" options={{ title: 'Планы', tabBarIcon: ({ focused }) => <PixelGlyph action="plans" tint={focused ? companion.highlight : color.muted} unit={2} /> }} />
        <Tabs.Screen name="rituals" options={{ title: 'Ритуалы', tabBarIcon: ({ focused }) => <PixelGlyph action="rituals" tint={focused ? companion.highlight : color.muted} unit={2} /> }} />
        <Tabs.Screen name="focus" options={{ title: 'Режим заговора', tabBarLabel: 'Заговор', tabBarIcon: ({ focused }) => <PixelGlyph action="focus" tint={focused ? companion.highlight : color.muted} unit={2} /> }} />
        <Tabs.Screen name="lair" options={{ title: 'Логово', tabBarIcon: ({ focused }) => <PixelGlyph action="lair" tint={focused ? companion.highlight : color.muted} unit={2} /> }} />
      </Tabs>
      <FeedbackOverlay />
    </>
  );
}

export default function Layout() {
  const [loaded, error] = useFonts({ BossPixel: require('../../assets/fonts/PressStart2P-Regular.ttf') });
  if (!loaded && !error) return null;
  return (
    <ThemeProvider value={theme}>
      <StatusBar style="light" />
      <GameProvider><Navigation /></GameProvider>
    </ThemeProvider>
  );
}
