import { minuteToTime } from '@/lib/api/format';
import { Select } from '../Select';

const STEP = 15;

/** Every quarter of an hour, plus the saved time if it falls between them. */
function options(current: number) {
  const minutes = Array.from({ length: (24 * 60) / STEP }, (_, index) => index * STEP);
  if (!minutes.includes(current)) minutes.push(current);
  return minutes.sort((a, b) => a - b).map((minute) => ({ value: minute, label: minuteToTime(minute) }));
}

export function TimeSelect({ value, onChange, label }: { value: number; onChange: (minute: number) => void; label: string }) {
  return <Select label={label} value={value} options={options(value)} onChange={onChange} className="w-32" />;
}
