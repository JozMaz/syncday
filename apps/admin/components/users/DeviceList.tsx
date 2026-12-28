import { appLabel, deviceName, modelPending, systemName } from '@/lib/devices';
import type { AdminDevice } from '@/lib/api/types';
import { Badge } from '../Badge';
import { LastSeen } from '../LastSeen';

/** A small phone drawn in CSS: an island on an iPhone, a punch hole on Android. */
function PhoneGlyph({ platform }: { platform: string }) {
  return (
    <span
      aria-hidden="true"
      className="relative flex h-12 w-[26px] shrink-0 justify-center rounded-[8px] border-[2.5px] border-zinc-800 bg-linear-to-br from-zinc-600 via-zinc-800 to-zinc-950 shadow-[0_6px_14px_-6px_rgb(15_23_42/0.5)] dark:border-zinc-600 dark:from-zinc-500 dark:via-zinc-700 dark:to-zinc-900"
    >
      <span className={platform === 'android' ? 'mt-1 size-1 rounded-full bg-zinc-950' : 'mt-1 h-1 w-2.5 rounded-full bg-zinc-950'} />
      <span className="absolute inset-x-1 bottom-1 h-0.5 rounded-full bg-white/25" />
    </span>
  );
}

/** Every phone the person has used the app on, the latest first. */
export function DeviceList({ devices }: { devices: AdminDevice[] }) {
  if (devices.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-zinc-300/80 px-4 py-5 text-center text-sm text-zinc-500 dark:border-white/10 dark:text-zinc-400">
        Zatím nic. Telefon se ukáže, až si appku příště otevře.
      </p>
    );
  }

  return (
    <ul className="flex flex-col gap-2">
      {devices.map((device, index) => {
        const app = appLabel(device);
        return (
          <li
            key={`${device.platform}|${device.model}`}
            className="flex items-center gap-3.5 rounded-xl bg-white px-3.5 py-3 ring-1 ring-zinc-900/[0.06] dark:bg-white/[0.03] dark:ring-white/[0.06]"
          >
            <PhoneGlyph platform={device.platform} />
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-2">
                <span className="truncate text-sm font-semibold" title={device.model || undefined}>
                  {deviceName(device.platform, device.model)}
                </span>
                {index === 0 && devices.length > 1 ? <Badge label="Poslední" tone="accent" /> : null}
              </span>
              <span className="block truncate text-xs text-zinc-500 dark:text-zinc-400">
                {[systemName(device.platform, device.osVersion), app && `verze ${app}`].filter(Boolean).join(' · ')}
              </span>
              {modelPending(device) ? (
                <span className="mt-0.5 block text-[11px] text-amber-600 dark:text-amber-400">Přesný model ukáže až aktualizace appky.</span>
              ) : null}
            </span>
            <span className="shrink-0 text-xs text-zinc-500 dark:text-zinc-400">
              <LastSeen at={device.lastSeenAt} />
            </span>
          </li>
        );
      })}
    </ul>
  );
}
