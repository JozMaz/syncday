import type { Image } from '@expo/ui/swift-ui';

export type SymbolName = NonNullable<Parameters<typeof Image>[0]['systemName']>;

export interface WidgetTone {
  light: string;
  dark: string;
}

export interface WidgetEntryItem {
  title: string;
  symbol: SymbolName;
  range: string;
  startsIn: string | null;
  tone: WidgetTone;
}

export interface WidgetCurrent extends WidgetEntryItem {
  progress: number;
  remaining: string;
}

export interface CurrentActivityProps {
  current: CurrentPayload | null;
  next: WidgetEntryItem | null;
  rest: WidgetEntryItem[];
  emptyLabel: string;
}

export type CurrentPayload = WidgetCurrent;

export const EMPTY_WIDGET_PROPS: CurrentActivityProps = {
  current: null,
  next: null,
  rest: [],
  emptyLabel: 'Nothing scheduled',
};
