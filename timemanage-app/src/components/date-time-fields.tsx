import { useState } from 'react';
import { Keyboard, StyleSheet, Text, View } from 'react-native';

import { dateKey, dayOffset, days, timePattern } from '../game/model';
import { Button, Chip, IconButton, ui, useInterfacePalette } from './game-ui';
import { PixelPressable } from './pixel-pressable';

type PickerField = { label: string; value: string; onChange: (value: string) => void };
const pair = (number: number) => String(number).padStart(2, '0');
const hours = Array.from({ length: 24 }, (_, hour) => hour);
const fiveMinutes = Array.from({ length: 12 }, (_, slot) => slot * 5);

function Choice({ label, selected, onPress, calendar = false }: {
  label: string; selected: boolean; onPress: () => void; calendar?: boolean;
}) {
  const palette = useInterfacePalette();
  return (
    <PixelPressable accessibilityRole="button" accessibilityState={{ selected }} onPress={onPress}
      style={[styles.choice, calendar && styles.calendarChoice, { backgroundColor: selected ? palette.primary : palette.inset,
        borderColor: selected ? palette.purple : palette.line }]}>
      <Text style={ui.body}>{label}</Text>
    </PixelPressable>
  );
}

export function TimeField({ label, value, onChange, fallback = '09:00' }: PickerField & { fallback?: string }) {
  const [draft, setDraft] = useState<number>();
  const hour = Math.floor((draft ?? 0) / 60);
  const minute = (draft ?? 0) % 60;
  const formatted = `${pair(hour)}:${pair(minute)}`;
  return (
    <View style={ui.stack}>
      <Button label={`${label} · ${value || 'выбрать время'}`} secondary onPress={() => {
        Keyboard.dismiss();
        const [h, m] = (timePattern.test(value) ? value : fallback).split(':').map(Number);
        setDraft(draft === undefined ? h * 60 + m : undefined);
      }} />
      {draft !== undefined && <>
        <Text style={ui.title}>{label} · {formatted}</Text>
        <Text style={ui.muted}>Часы</Text>
        <View style={ui.wrap}>
          {hours.map(option => <Choice key={option} label={pair(option)} selected={option === hour}
            onPress={() => setDraft(option * 60 + minute)} />)}
        </View>
        <Text style={ui.muted}>Минуты</Text>
        <View style={ui.wrap}>
          {fiveMinutes.map(option => <Choice key={option} label={pair(option)} selected={option === minute}
            onPress={() => setDraft(hour * 60 + option)} />)}
        </View>
        <View style={ui.wrap}>
          <Chip label="−1 мин" selected={false} onPress={() => setDraft((draft + 1439) % 1440)} />
          <Chip label="+1 мин" selected={false} onPress={() => setDraft((draft + 1) % 1440)} />
        </View>
        <Button label={`Выбрать ${formatted}`} onPress={() => { onChange(formatted); setDraft(undefined); }} />
      </>}
    </View>
  );
}

export function DateField({ label, value, onChange, today }: PickerField & { today: string }) {
  const [month, setMonth] = useState<string>();
  const first = new Date(`${month ?? value.slice(0, 7)}-01T12:00:00`);
  const monthStart = dateKey(first);
  const offset = (first.getDay() + 6) % 7;
  const last = new Date(first.getTime());
  last.setMonth(last.getMonth() + 1, 0);
  const cells = Math.ceil((offset + last.getDate()) / 7) * 7;

  function navigate(step: number) {
    const next = new Date(first.getTime());
    next.setMonth(next.getMonth() + step);
    setMonth(dateKey(next).slice(0, 7));
  }

  function choose(date: string) {
    onChange(date);
    setMonth(undefined);
  }

  return (
    <View style={ui.stack}>
      <Button label={`${label} · ${value.split('-').reverse().join('.')}`} secondary onPress={() => {
        Keyboard.dismiss();
        setMonth(month === undefined ? value.slice(0, 7) : undefined);
      }} />
      {month !== undefined && <>
        <View style={ui.between}>
          <IconButton name="chevron-back" label="Предыдущий месяц" onPress={() => navigate(-1)} />
          <Text style={[ui.body, ui.center]}>{first.toLocaleDateString('ru-RU', { month: 'long', year: 'numeric' })}</Text>
          <IconButton name="chevron-forward" label="Следующий месяц" onPress={() => navigate(1)} />
        </View>
        <View style={styles.week}>
          {days.map(day => <Text key={day} style={[ui.muted, ui.center, styles.calendarCell]}>{day}</Text>)}
        </View>
        {Array.from({ length: cells / 7 }, (_, week) => (
          <View key={week} style={styles.week}>
            {days.map((day, column) => {
              const date = dayOffset(monthStart, week * 7 + column - offset);
              return <View key={day} style={styles.calendarCell}>
                {date.startsWith(month) && <Choice calendar label={String(Number(date.slice(-2)))}
                  selected={date === value} onPress={() => choose(date)} />}
              </View>;
            })}
          </View>
        ))}
        <Button label="Сегодня" secondary onPress={() => choose(today)} />
      </>}
    </View>
  );
}

const styles = StyleSheet.create({
  choice: { minWidth: 36, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  calendarChoice: { minWidth: 0 },
  calendarCell: { flex: 1, minWidth: 0 },
  week: { flexDirection: 'row', gap: 4 },
});
