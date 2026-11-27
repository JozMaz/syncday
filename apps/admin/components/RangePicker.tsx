import { RANGE_LABEL } from '@/lib/api/format';
import { STAT_RANGES, type StatRange } from '@/lib/api/types';
import { Segmented } from './Segmented';

export function RangePicker({ value, onChange }: { value: StatRange; onChange: (range: StatRange) => void }) {
  return (
    <Segmented
      label="Období"
      options={STAT_RANGES.map((range) => ({ value: range, label: RANGE_LABEL[range] }))}
      value={value}
      onChange={onChange}
    />
  );
}
