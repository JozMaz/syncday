import { deviceName, systemName } from '@/lib/devices';
import type { AdminDevice } from '@/lib/api/types';
import { Icon } from './icons';

/** "iPhone 13 · iOS 26.2" on one line, the raw model code in the tooltip. */
export function DeviceLabel({ device }: { device: AdminDevice | null }) {
  if (!device) return <span className="text-zinc-400">—</span>;
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap" title={device.model || undefined}>
      <Icon name="phone" className="size-3.5 text-zinc-400" />
      <span className="font-medium text-zinc-700 dark:text-zinc-200">{deviceName(device.platform, device.model)}</span>
      <span className="text-zinc-400">{systemName(device.platform, device.osVersion)}</span>
    </span>
  );
}
