import { canWriteEvents, type Group } from '@scheduler/core';
import { useState } from 'react';
import { TextInput } from 'react-native';
import { postNote } from '@/db';
import { useGroupNotes, useGroups, useProfiles } from '@/hooks';
import { t } from '@/i18n';
import { useTheme } from '@/theme';
import { Column, FormBlock, FormGroup, Pressable, Row, Section, Text } from '@/ui';

const SHOWN = 3;
const DATE = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' });

export function GroupNotesSection({ group }: { group: Group }) {
  const theme = useTheme();
  const profiles = useProfiles();
  const { access } = useGroups();
  const notes = useGroupNotes().filter((note) => note.groupId === group.id).slice(0, SHOWN);
  const [draft, setDraft] = useState('');
  const canPost = group.ownerPlan === 'pro' && canWriteEvents(access(group.id)!);

  if (!canPost && notes.length === 0) return null;

  const post = () => {
    const text = draft.trim();
    if (!text) return;
    void postNote(group.id, text);
    setDraft('');
  };

  return (
    <Section title={t('notes.title')} footer={canPost ? t('notes.footer') : undefined}>
      <FormGroup>
        {notes.map((note) => (
          <FormBlock key={note.id}>
            <Column gap="xs">
              <Text variant="body">{note.text}</Text>
              <Text variant="caption" color="tertiary">
                {`${profiles.nameOf(note.authorId)} · ${DATE.format(new Date(note.createdAt))}`}
              </Text>
            </Column>
          </FormBlock>
        ))}
        {canPost ? (
          <FormBlock>
            <Row gap="sm" align="center">
              <TextInput
                value={draft}
                onChangeText={setDraft}
                placeholder={t('notes.placeholder')}
                placeholderTextColor={theme.color.textTertiary}
                multiline
                style={{ ...theme.type.body, color: theme.color.text, flex: 1 }}
              />
              <Pressable haptic="medium" scaleOnPress onPress={post} disabled={!draft.trim()}>
                <Text variant="headline" color="accent">
                  {t('notes.post')}
                </Text>
              </Pressable>
            </Row>
          </FormBlock>
        ) : null}
      </FormGroup>
    </Section>
  );
}
