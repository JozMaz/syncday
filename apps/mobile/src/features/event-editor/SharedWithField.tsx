import { ActionSheetIOS } from 'react-native';
import { useGroups } from '@/hooks';
import { t } from '@/i18n';
import { FormGroup, FormRow, Section } from '@/ui';

interface Props {
  value: string | null;
  onChange: (groupId: string | null) => void;
}

/**
 * Where the event lives. Only groups the viewer may write to are offered, so
 * the picker cannot produce an event the server would refuse.
 */
export function SharedWithField({ value, onChange }: Props) {
  const { writable, byId } = useGroups();
  if (writable.length === 0) return null;

  const options = [
    { id: null as string | null, label: t('event.personal') },
    ...writable.map((summary) => ({ id: summary.group.id, label: summary.group.name })),
  ];

  const open = () =>
    ActionSheetIOS.showActionSheetWithOptions(
      {
        options: [...options.map((option) => option.label), t('common.cancel')],
        cancelButtonIndex: options.length,
        title: t('event.sharedWith'),
      },
      (index) => {
        if (index < options.length) onChange(options[index]!.id);
      },
    );

  const current = value ? (byId.get(value)?.group.name ?? t('event.personal')) : t('event.personal');

  return (
    <Section title={t('event.sharedWith')}>
      <FormGroup>
        <FormRow label={t('event.sharedWith')} detail={current} showChevron onPress={open} />
      </FormGroup>
    </Section>
  );
}
