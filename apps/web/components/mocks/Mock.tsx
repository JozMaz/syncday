import { DayWidget } from '@/components/widgets/DayWidget';
import type { DayPlan } from '@/lib/content';
import { AnnouncementMock, type AnnouncementData } from './AnnouncementMock';
import { AvailabilityMock, type AvailabilityData } from './AvailabilityMock';
import { ChecklistMock, type ChecklistData } from './ChecklistMock';
import { GoalMock, type GoalData } from './GoalMock';
import { PlansMock, type PlansData } from './PlansMock';
import { ProgressMock, type ProgressData } from './ProgressMock';
import { RsvpMock, type RsvpData } from './RsvpMock';

export type MockData =
  | ({ kind: 'announcement' } & AnnouncementData)
  | ({ kind: 'availability' } & AvailabilityData)
  | ({ kind: 'checklist' } & ChecklistData)
  | ({ kind: 'goal' } & GoalData)
  | ({ kind: 'plans' } & PlansData)
  | ({ kind: 'progress' } & ProgressData)
  | ({ kind: 'rsvp' } & RsvpData)
  | { kind: 'widget'; plan: DayPlan };

/** One piece of the app, drawn for the site from the data it's given. */
export function Mock({ data }: { data: MockData }) {
  switch (data.kind) {
    case 'announcement':
      return <AnnouncementMock {...data} />;
    case 'availability':
      return <AvailabilityMock {...data} />;
    case 'checklist':
      return <ChecklistMock {...data} />;
    case 'goal':
      return <GoalMock {...data} />;
    case 'plans':
      return <PlansMock {...data} />;
    case 'progress':
      return <ProgressMock {...data} />;
    case 'rsvp':
      return <RsvpMock {...data} />;
    case 'widget':
      return <DayWidget size="medium" plan={data.plan} />;
  }
}
