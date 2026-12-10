import { useFonts } from 'expo-font';
import { NavigationBar } from 'expo-navigation-bar';
import { DarkTheme, Tabs, ThemeProvider } from 'expo-router';
import { PlatformPressable } from 'expo-router/react-navigation';
import { StatusBar } from 'expo-status-bar';
import { type ComponentProps, useState } from 'react';
import { ActivityIndicator, Animated, Platform, Text, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { Button, color, crimsonPalette, FeedbackOverlay, Icon, IconButton, InterfacePalette, Page, ui } from '../components/game-ui';
import { PixelGlyph } from '../components/lair-scene';
import { useButtonMotion } from '../components/pixel-pressable';
import { ReminderSettings } from '../components/reminder-settings';
import { GameProvider, useGame } from '../game/use-game';

const theme = { ...DarkTheme, colors: { ...DarkTheme.colors, background: color.bg, card: color.card, border: color.line } };

function TabButton({ children, onPressIn, onPressOut, accent, ...props }: ComponentProps<typeof PlatformPressable> & { accent: string }) {
  const motion = useButtonMotion();
  return (
    <PlatformPressable {...props}
      onPressIn={event => { motion.pressIn(); onPressIn?.(event); }}
      onPressOut={event => { motion.pressOut(); onPressOut?.(event); }}>
      <Animated.View style={[ui.tabFace, motion.style]}>
        {props.accessibilityState?.selected && <View pointerEvents="none" style={[ui.tabSignal,
          { backgroundColor: accent, boxShadow: `0px 0px 9px ${accent}80` }]} />}
        {children}
      </Animated.View>
    </PlatformPressable>
  );
}

function Navigation() {
  const { game, companion, storageError, retryStorage } = useGame();
  const [settings, setSettings] = useState(false);
  const palette = companion.id === 'vex' ? crimsonPalette : color;
  if (!game) {
    return (
      <Page safeTop>
        {storageError ? <>
          <Text style={ui.title}>Не удалось открыть сохранение</Text>
          <Button label="Повторить" onPress={retryStorage} />
        </> : <ActivityIndicator color={color.purple} accessibilityLabel="Загрузка сохранения" />}
      </Page>
    );
  }
  return (
    <InterfacePalette.Provider value={palette}>
      <ThemeProvider value={palette === color ? theme : { ...theme, colors: {
        ...theme.colors, background: palette.bg, card: palette.card, border: palette.line,
        primary: palette.purple, text: palette.text,
      } }}>
      <Tabs screenOptions={({ route }) => ({
        headerStyle: { backgroundColor: palette.bg },
        headerShadowVisible: false,
        headerTitleAlign: 'left',
        headerTitleStyle: ui.heading,
        headerRight: () => <View style={ui.headerAction}>
          {route.name === 'lair' && <View style={ui.row} accessible accessibilityLabel={`${game.coins} Кристаллов`}>
            <Icon name="diamond-outline" tint={color.gold} size={15} />
            <Text style={[ui.badge, { color: color.gold }]}>{game.coins}</Text>
          </View>}
          <IconButton name="settings-outline" label="Настройки уведомлений" onPress={() => setSettings(true)} />
        </View>,
        tabBarStyle: { backgroundColor: palette.card, borderTopColor: palette.line, borderTopWidth: 1 },
        tabBarLabelStyle: ui.tabLabel,
        tabBarLabelPosition: 'below-icon',
        tabBarActiveBackgroundColor: palette.inset,
        tabBarButton: props => <TabButton {...props} accent={companion.accent} />,
        tabBarActiveTintColor: companion.highlight,
        tabBarInactiveTintColor: palette.muted,
      })}>
        <Tabs.Screen name="index" options={{ title: 'Планы', tabBarIcon: ({ focused }) => <PixelGlyph action="plans" tint={focused ? companion.highlight : color.muted} unit={2} /> }} />
        <Tabs.Screen name="rituals" options={{ title: 'Ритуалы', tabBarIcon: ({ focused }) => <PixelGlyph action="rituals" tint={focused ? companion.highlight : color.muted} unit={2} /> }} />
        <Tabs.Screen name="focus" options={{ title: 'Режим заговора', tabBarLabel: 'Заговор', tabBarIcon: ({ focused }) => <PixelGlyph action="focus" tint={focused ? companion.highlight : color.muted} unit={2} /> }} />
        <Tabs.Screen name="lair" options={{ title: 'Логово', tabBarIcon: ({ focused }) => <PixelGlyph action="lair" tint={focused ? companion.highlight : color.muted} unit={2} /> }} />
      </Tabs>
      <FeedbackOverlay />
      {settings && <ReminderSettings close={() => setSettings(false)} />}
      </ThemeProvider>
    </InterfacePalette.Provider>
  );
}

export default function Layout() {
  const [loaded, error] = useFonts({
    BossPixel: require('../../assets/fonts/PressStart2P-Regular.ttf'),
    BossSans: require('../../assets/fonts/Rubik.ttf'),
  });
  if (!loaded && !error) return null;
  return (
    <GestureHandlerRootView style={[ui.flex, { backgroundColor: color.card }]}>
      <ThemeProvider value={theme}>
        <StatusBar style="light" />
        {Platform.OS === 'android' && <NavigationBar style="light" />}
        <GameProvider><Navigation /></GameProvider>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
