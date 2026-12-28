import { appLabel, deviceName, modelPending, systemName } from '@/lib/devices';
import type { AdminDevice } from '@/lib/api/types';
import { Icon } from '../icons';
import { LastSeen } from '../LastSeen';

/** Every phone the person has used the app on, the latest first. */
export function DeviceList({ devices }: { devices: AdminDevice[] }) {
  if (devices.length === 0) {
    return <p className="text-sm text-zinc-400">Zatím nic. Telefon se ukáže, až si appku příště otevře.</p>;
  }

  return (
    <ul className="flex flex-col gap-2">
      {devices.map((device) => {
        const app = appLabel(device);
        return (
          <li
            key={`${device.platform}|${device.model}`}
            className="flex items-center gap-3 rounded-xl border border-zinc-200/70 bg-white/70 p-3 dark:border-white/[0.06] dark:bg-white/[0.03]"
          >
            <span className="flex size-10 items-center justify-center rounded-xl bg-linear-to-br from-zinc-800 to-zinc-950 text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.15)] dark:from-zinc-700 dark:to-zinc-900">
              <Icon name="phone" className="size-[18px]" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold" title={device.model || undefined}>
                {deviceName(device.platform, device.model)}
              </span>
              <span className="block truncate text-xs text-zinc-500 dark:text-zinc-400">
                {[systemName(device.platform, device.osVersion), app && `appka ${app}`].filter(Boolean).join(' · ')}
              </span>
              {modelPending(device) ? (
                <span className="block text-[11px] text-amber-600 dark:text-amber-400">Přesný model ukáže až aktualizace appky.</span>
              ) : null}
            </span>
            <span className="shrink-0 text-xs text-zinc-500">
              <LastSeen at={device.lastSeenAt} />
            </span>
          </li>
        );
      })}
    </ul>
  );
}
