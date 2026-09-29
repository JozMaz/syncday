import { ScrollView } from 'react-native';
import { useGroups } from '@/hooks';
import { t } from '@/i18n';
import { useTheme } from '@/theme';
import { Row } from '@/ui';
import { ScopeChip } from './ScopeChip';
import { useScope } from './ScopeContext';

/** Only there once there is something to switch between. */
export function ScopeSwitcher() {
  const theme = useTheme();
  const { groups } = useGroups();
  const { scope, setScope } = useScope();

  if (groups.length === 0) return null;

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{ marginHorizontal: -theme.spacing.lg }}
      contentContainerStyle={{ paddingHorizontal: theme.spacing.lg }}
    >
      <Row gap="sm">
        <ScopeChip
          label={t('today.scopeAll')}
          symbol="square.stack.fill"
          selected={scope === 'all'}
          onPress={() => setScope('all')}
        />
        <ScopeChip
          label={t('today.scopePersonal')}
          symbol="person.fill"
          selected={scope === 'personal'}
          onPress={() => setScope('personal')}
        />
        {groups.map(({ group }) => (
          <ScopeChip
            key={group.id}
            label={group.name}
            groupId={group.id}
            selected={scope === group.id}
            onPress={() => setScope(group.id)}
          />
        ))}
      </Row>
    </ScrollView>
  );
}
