import { addDays, parseLocalDate, startOfIsoWeek, type LocalDate } from '@scheduler/core';
import { useCallback, useMemo, useState } from 'react';
import { View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useDerivedValue,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { useTheme } from '@/theme';
import { Column, Pressable, Row, SPRING, Text, TIMING } from '@/ui';
import { useWeekSwipe } from './useWeekSwipe';

const LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const DOT = 36;
/** Caption line height plus the column gap above the day number. */
const LETTER_HEIGHT = 17 + 4;

interface Props {
  date: LocalDate;
  today: LocalDate;
  onSelect: (date: LocalDate) => void;
}

interface CellProps {
  day: LocalDate;
  letter: string;
  index: number;
  selectedIndex: SharedValue<number>;
  isToday: boolean;
  onPress: () => void;
}

function DayCell({ day, letter, index, selectedIndex, isToday, onPress }: CellProps) {
  const theme = useTheme();
  const { day: dayNumber } = parseLocalDate(day);

  // interpolateColor needs a plain number, so the timing drives a shared value
  // rather than being passed in as an animation object.
  const progress = useDerivedValue(() =>
    withTiming(selectedIndex.value === index ? 1 : 0, TIMING.fast),
  );

  const labelStyle = useAnimatedStyle(() => ({
    color: interpolateColor(progress.value, [0, 1], [theme.color.text, theme.color.onAccent]),
  }));

  return (
    <Pressable onPress={onPress} haptic="selection" dimOnPress={false} style={{ flex: 1 }}>
      <Column gap="xs" align="center">
        <Text variant="caption" color="tertiary">
          {letter}
        </Text>

        <View
          style={{
            width: DOT,
            height: DOT,
            borderRadius: DOT / 2,
            alignItems: 'center',
            justifyContent: 'center',
            borderWidth: isToday ? 1.5 : 0,
            borderColor: theme.color.accent,
          }}
        >
          <Animated.Text style={[theme.type.callout, labelStyle]}>{dayNumber}</Animated.Text>
        </View>
      </Column>
    </Pressable>
  );
}

export function WeekStrip({ date, today, onSelect }: Props) {
  const theme = useTheme();
  const [width, setWidth] = useState(0);

  const days = useMemo(() => {
    const monday = startOfIsoWeek(date);
    return Array.from({ length: 7 }, (_, index) => addDays(monday, index));
  }, [date]);

  const turn = useCallback((direction: 1 | -1) => onSelect(addDays(date, direction * 7)), [date, onSelect]);
  const swipe = useWeekSwipe(width, turn);

  const index = days.indexOf(date);
  const selectedIndex = useDerivedValue(() => index, [index]);
  // No gap between cells, so a cell is exactly one seventh of the row and the
  // highlight cannot accumulate drift across the week.
  const cell = width / days.length;

  // The highlight is one view that glides between cells, the way Calendar moves
  // its selection rather than repainting each day.
  const highlightStyle = useAnimatedStyle(() => ({
    opacity: withTiming(cell > 0 && index >= 0 ? 1 : 0, TIMING.fast),
    transform: [
      { translateX: withSpring(index * cell + (cell - DOT) / 2, SPRING.gentle) },
    ],
  }));

  return (
    <GestureDetector gesture={swipe.gesture}>
      <Animated.View
        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
        style={swipe.style}
      >
        <Animated.View
          pointerEvents="none"
          style={[
            {
              position: 'absolute',
              // `left: 0` pins the origin explicitly; without it an absolutely
              // positioned child is placed by the parent's alignment rules, which
              // silently shifts the whole track.
              left: 0,
              top: LETTER_HEIGHT,
              width: DOT,
              height: DOT,
              borderRadius: DOT / 2,
              backgroundColor: theme.color.accent,
            },
            highlightStyle,
          ]}
        />

        <Row align="center">
          {days.map((day, position) => (
            <DayCell
              key={day}
              day={day}
              letter={LETTERS[position] ?? ''}
              index={position}
              selectedIndex={selectedIndex}
              isToday={day === today}
              onPress={() => onSelect(day)}
            />
          ))}
        </Row>
      </Animated.View>
    </GestureDetector>
  );
}
