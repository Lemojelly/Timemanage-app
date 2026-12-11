import { useFonts } from 'expo-font';
import { NavigationBar } from 'expo-navigation-bar';
import { DarkTheme, Tabs, ThemeProvider } from 'expo-router';
import { PlatformPressable } from 'expo-router/react-navigation';
import { StatusBar } from 'expo-status-bar';
import { type ComponentProps, useState } from 'react';
import { Animated, Image, Platform, StyleSheet, Text, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { Button, ButtonShine, color, crimsonPalette, FeedbackOverlay, Icon, IconButton, InterfacePalette, Page, PixelCursor, TitleBarBackground, ui, useInterfacePalette } from '../components/game-ui';
import { PixelGlyph } from '../components/lair-scene';
import { useButtonMotion } from '../components/pixel-pressable';
import { ReminderSettings } from '../components/reminder-settings';
import { GameProvider, useGame } from '../game/use-game';

const theme = { ...DarkTheme, colors: { ...DarkTheme.colors, background: color.bg, card: color.card, border: color.line } };
const launchLogo = require('../../assets/images/launch-logo.png');

function LaunchScreen() {
  return (
    <View accessible accessibilityLabel="Загрузка Логова" style={launchStyles.screen}>
      <Image source={launchLogo} resizeMode="contain" style={launchStyles.logo} />
    </View>
  );
}

const launchStyles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#000000', alignItems: 'center', justifyContent: 'center' },
  logo: { width: 76, height: 76 },
});

function TabButton({ children, onPressIn, onPressOut, accent, ...props }: ComponentProps<typeof PlatformPressable> & { accent: string }) {
  const motion = useButtonMotion();
  const palette = useInterfacePalette();
  const selected = props.accessibilityState?.selected === true;
  return (
    <PlatformPressable {...props}
      onPressIn={event => { motion.pressIn(); onPressIn?.(event); }}
      onPressOut={event => { motion.pressOut(); onPressOut?.(event); }}>
      <Animated.View style={[ui.tabFace, {
        backgroundColor: selected ? palette.primary : palette.card,
        borderColor: selected ? accent : palette.line,
        borderBottomColor: palette.keyEdge,
      }, motion.style]}>
        <ButtonShine pressed={selected} />
        {selected && <View pointerEvents="none" style={ui.tabCursor}>
          <PixelCursor tint={palette === crimsonPalette ? palette.gold : accent} />
        </View>}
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
    if (!storageError) return <LaunchScreen />;
    return (
      <Page safeTop>
        <Text style={ui.title}>Не удалось открыть сохранение</Text>
        <Button label="Повторить" onPress={retryStorage} />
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
        headerStyle: { backgroundColor: palette.primary },
        headerBackground: () => <TitleBarBackground />,
        headerShadowVisible: false,
        headerTitleAlign: 'left',
        headerTitleStyle: ui.heading,
        headerRight: () => <View style={ui.headerAction}>
          {palette === crimsonPalette && <View accessible={false} importantForAccessibility="no-hide-descendants">
            <Icon name="cut-outline" tint={palette.gold} size={16} />
          </View>}
          {route.name === 'lair' && <View style={ui.row} accessible accessibilityLabel={`${game.coins} Кристаллов`}>
            <Icon name="diamond-outline" tint={color.gold} size={15} />
            <Text style={[ui.badge, { color: color.gold }]}>{game.coins}</Text>
          </View>}
          <IconButton name="settings-outline" label="Настройки уведомлений" onPress={() => setSettings(true)} />
        </View>,
        tabBarStyle: { backgroundColor: palette.card, borderTopColor: palette.line, borderTopWidth: 1 },
        tabBarLabelStyle: ui.tabLabel,
        tabBarLabelPosition: 'below-icon',
        tabBarButton: props => <TabButton {...props} accent={companion.accent} />,
        tabBarActiveTintColor: companion.highlight,
        tabBarInactiveTintColor: palette.muted,
      })}>
        <Tabs.Screen name="index" options={{ title: 'Планы', tabBarIcon: ({ color: tint }) => <PixelGlyph action="plans" tint={tint} unit={2} /> }} />
        <Tabs.Screen name="rituals" options={{ title: 'Ритуалы', tabBarIcon: ({ color: tint }) => <PixelGlyph action="rituals" tint={tint} unit={2} /> }} />
        <Tabs.Screen name="focus" options={{ title: 'Режим заговора', tabBarLabel: 'Заговор', tabBarIcon: ({ color: tint }) => <PixelGlyph action="focus" tint={tint} unit={2} /> }} />
        <Tabs.Screen name="lair" options={{ title: 'Логово', tabBarIcon: ({ color: tint }) => <PixelGlyph action="lair" tint={tint} unit={2} /> }} />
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
  if (!loaded && !error) return <LaunchScreen />;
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
