import { SegmentedControl } from '@expo/ui/community/segmented-control';
import { useTheme } from '@/theme';

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
}

export interface SegmentedProps<T extends string> {
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
}

export function Segmented<T extends string>({ options, value, onChange }: SegmentedProps<T>) {
  const theme = useTheme();
  const selectedIndex = Math.max(
    0,
    options.findIndex((option) => option.value === value),
  );

  return (
    <SegmentedControl
      values={options.map((option) => option.label)}
      selectedIndex={selectedIndex}
      appearance={theme.scheme}
      tintColor={theme.color.accent}
      onChange={({ nativeEvent }) => {
        const next = options[nativeEvent.selectedSegmentIndex];
        if (next) onChange(next.value);
      }}
    />
  );
}
