'use client';

import { useEffect } from 'react';
import { useUser } from '@/lib/api/queries';
import type { AdminUser, UserDetail } from '@/lib/api/types';
import { PromoControls } from '../PromoControls';
import { QueryState, Skeleton } from '../QueryState';
import { StatsControls } from '../StatsControls';
import { AccountFacts } from './AccountFacts';
import { DeviceList } from './DeviceList';
import { SheetSection } from './SheetSection';
import { SheetToolbar } from './SheetToolbar';
import { UserHero } from './UserHero';
import { UserHistory } from './UserHistory';
import { UserMetrics, UserMetricsSkeleton } from './UserMetrics';

interface Props {
  id: string;
  /** The row from the list, so the top shows at once while the rest loads. */
  preview?: AdminUser;
  /** "3 z 50", when the person came from the list. */
  position?: string;
  onPrev?: () => void;
  onNext?: () => void;
  onClose: () => void;
}

const typing = (target: EventTarget | null) =>
  target instanceof Element && target.closest('input, textarea, [role="combobox"], [role="listbox"]') !== null;

/** Left and right arrows walk the list without closing the sheet. */
function useArrowKeys(onPrev?: () => void, onNext?: () => void) {
  useEffect(() => {
    const step = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.altKey || event.metaKey || event.ctrlKey || typing(event.target)) return;
      const move = event.key === 'ArrowLeft' ? onPrev : event.key === 'ArrowRight' ? onNext : undefined;
      if (!move) return;
      event.preventDefault();
      move();
    };
    document.addEventListener('keydown', step);
    return () => document.removeEventListener('keydown', step);
  }, [onPrev, onNext]);
}

function HeroSkeleton() {
  return (
    <div className="flex items-center gap-5 px-5 pt-14 pb-7 md:px-8 md:pt-16">
      <Skeleton className="size-[72px] rounded-full" />
      <div className="flex flex-col gap-2.5">
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-4 w-64" />
      </div>
    </div>
  );
}

function Details({ user }: { user: UserDetail }) {
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
      <div className="flex min-w-0 flex-col gap-4">
        <SheetSection
          title="Telefony"
          icon="phone"
          aside={user.devices.length > 1 ? <span className="text-xs text-zinc-500">{user.devices.length}</span> : null}
        >
          <DeviceList devices={user.devices} />
        </SheetSection>
        <SheetSection title="Účet" icon="user">
          <AccountFacts user={user} />
        </SheetSection>
      </div>
      <div className="flex min-w-0 flex-col gap-4">
        <SheetSection title="Pro zdarma" icon="gift">
          <PromoControls user={user} />
        </SheetSection>
        <SheetSection title="Statistiky" icon="shield">
          <StatsControls user={user} />
        </SheetSection>
        {user.history.length > 0 ? (
          <SheetSection title="Historie" icon="clock">
            <UserHistory history={user.history} />
          </SheetSection>
        ) : null}
      </div>
    </div>
  );
}

function DetailsSkeleton() {
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
      <Skeleton className="h-44 rounded-2xl" />
      <Skeleton className="h-44 rounded-2xl" />
    </div>
  );
}

/** One person: who they are, what they use the app on, and free Pro. Never what they planned. */
export function UserSheet({ id, preview, position, onPrev, onNext, onClose }: Props) {
  const { data: user, error } = useUser(id);
  const top = user ?? preview;
  useArrowKeys(onPrev, onNext);

  return (
    <div className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain">
      <SheetToolbar onPrev={onPrev} onNext={onNext} onClose={onClose} />
      <div key={id} className="animate-fade">
        {top ? <UserHero user={top} position={position} /> : <HeroSkeleton />}
        <div className="flex flex-col gap-4 px-5 pb-6 md:px-8 md:pb-8">
          {error ? (
            <QueryState loading={false} error={error} />
          ) : user ? (
            <>
              <UserMetrics user={user} />
              <Details user={user} />
            </>
          ) : (
            <>
              <UserMetricsSkeleton />
              <DetailsSkeleton />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
