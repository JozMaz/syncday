import { addDays, type LocalDate } from '@scheduler/core';
import { useCallback, useEffect, useRef, useState } from 'react';
import { FlatList, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { WeekPage } from './WeekPage';
import { mondayAt, WEEK_COUNT, weekIndexOf } from './weekPaging';

interface Props {
  date: LocalDate;
  today: LocalDate;
  onSelect: (date: LocalDate) => void;
}

/** Weekday letter, gap and day dot: the page's height before it has been measured. */
const STRIP_HEIGHT = 17 + 4 + 36;

const PAGES = Array.from({ length: WEEK_COUNT }, (_, index) => index);

/**
 * The week as a pager: the neighbouring weeks ride in under the finger while
 * swiping, and settling on one moves the selection to the same weekday there.
 * Changing the day any other way scrolls the pager to follow.
 */
export function WeekStrip({ date, today, onSelect }: Props) {
  const [width, setWidth] = useState(0);
  const list = useRef<FlatList<number>>(null);
  // Anchored once, so page numbers stay put while the day changes.
  const anchor = useRef(today).current;
  const index = weekIndexOf(anchor, date);
  const shown = useRef(index);

  useEffect(() => {
    if (width === 0 || shown.current === index) return;
    shown.current = index;
    list.current?.scrollToIndex({ index, animated: true });
  }, [index, width]);

  const settle = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      if (width === 0) return;
      const page = Math.round(event.nativeEvent.contentOffset.x / width);
      if (page === shown.current) return;
      const weeks = page - shown.current;
      shown.current = page;
      onSelect(addDays(date, weeks * 7));
    },
    [width, date, onSelect],
  );

  return (
    <View
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      style={{ minHeight: STRIP_HEIGHT }}
    >
      {width > 0 ? (
        <FlatList
          ref={list}
          data={PAGES}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          extraData={`${date}${today}`}
          initialScrollIndex={index}
          getItemLayout={(_, page) => ({ length: width, offset: width * page, index: page })}
          keyExtractor={(page) => String(page)}
          initialNumToRender={1}
          windowSize={3}
          maxToRenderPerBatch={3}
          onMomentumScrollEnd={settle}
          renderItem={({ item: page }) => (
            <WeekPage
              monday={mondayAt(anchor, page)}
              date={date}
              today={today}
              width={width}
              onSelect={onSelect}
            />
          )}
        />
      ) : null}
    </View>
  );
}
