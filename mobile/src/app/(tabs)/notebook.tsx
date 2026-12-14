// The Notebook: words, phrases and corrections the learner saved, a review of the cards that are
// due, and a way to add more.
import type { VocabItem } from '@shared/apiClient';
import { dueItems, nextDue, REVIEW_BATCH } from '@shared/vocab';
import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import Scene from '@/components/brand/Scene';
import AddToNotebook from '@/components/notebook/AddToNotebook';
import NotebookReview from '@/components/notebook/NotebookReview';
import NotebookRow from '@/components/notebook/NotebookRow';
import Button from '@/components/ui/Button';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import LoadError from '@/components/ui/LoadError';
import Panel from '@/components/ui/Panel';
import SearchField from '@/components/ui/SearchField';
import Segmented from '@/components/ui/Segmented';
import { Title, Txt } from '@/components/ui/Text';
import { dueText } from '@/lib/format';
import { useVocab } from '@/state/vocab';
import { useWorkspace } from '@/state/workspace';
import { useTheme } from '@/lib/theme';

const KINDS = ['all', 'word', 'phrase', 'fix'] as const;
type Kind = (typeof KINDS)[number];

function matches(item: VocabItem, kind: Kind, query: string) {
  if (kind !== 'all' && item.kind !== kind) return false;
  const q = query.trim().toLowerCase();
  return !q || [item.text, item.prompt, item.note, item.vi].some((x) => x && x.toLowerCase().includes(q));
}

export default function NotebookTab() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const vocab = useVocab()!;
  const { config } = useWorkspace();
  const { items, error, now, load } = vocab;
  const [reviewQueue, setReviewQueue] = useState<VocabItem[] | null>(null);
  const [kind, setKind] = useState<Kind>('all');
  const [query, setQuery] = useState('');
  const [adding, setAdding] = useState(false);
  const [deleting, setDeleting] = useState<{ item: VocabItem; busy: boolean; error: string } | null>(null);

  // Opening the tab refreshes the list (another device may have added or reviewed items).
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const due = useMemo(() => (items ? dueItems(items, now) : []), [items, now]);
  const shown = useMemo(() => (items || []).filter((i) => matches(i, kind, query)), [items, kind, query]);

  if (reviewQueue) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <NotebookReview queue={reviewQueue} onExit={() => setReviewQueue(null)} />
      </View>
    );
  }

  async function confirmDelete() {
    if (!deleting) return;
    const item = deleting.item;
    setDeleting({ item, busy: true, error: '' });
    try {
      await vocab.remove(item.id);
      setDeleting(null);
    } catch (e) {
      setDeleting({ item, busy: false, error: t('notebook.deleteFailed', { error: (e as Error).message }) });
    }
  }

  const upcomingAt = items && nextDue(items, now);
  const upcoming = upcomingAt ? items.find((i) => Date.parse(i.due_at) === upcomingAt) : undefined;
  const reviewCount = Math.min(due.length, REVIEW_BATCH);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
        <View style={{ padding: 20, paddingBottom: 44, gap: 16, flexGrow: 1 }}>
          <Title
            size="md"
            accent={items ? t('notebook.count', { count: items.length }) : t('notebook.loading')}
          >
            {t('notebook.title')}
          </Title>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 1 }}>
              <Button
                icon="layers"
                block
                disabled={!due.length}
                title={due.length ? t('notebook.review', { count: reviewCount }) : t('notebook.caughtUp')}
                onPress={() => setReviewQueue(due.slice(0, REVIEW_BATCH))}
              />
            </View>
            <Button variant="ghost" icon="plus" title={t('notebook.add')} onPress={() => setAdding(true)} />
          </View>
          {!due.length && upcoming && (
            <Txt size="small" tone="mute">
              {t('notebook.nextReview', { when: dueText(t, upcoming, now) })}
            </Txt>
          )}

          {!items && !!error && <LoadError what={t('notebook.what')} message={error} onRetry={load} />}

          {items && items.length === 0 && (
            <Panel style={{ gap: 6 }}>
              <Txt weight="semibold" tone="inkStrong">
                {t('notebook.empty')}
              </Txt>
              <Txt size="small" tone="mute">
                {t('notebook.emptyBody')}
              </Txt>
            </Panel>
          )}

          {items && items.length > 0 && (
            <>
              <Segmented<Kind>
                label={t('notebook.filter')}
                value={kind}
                onChange={setKind}
                options={KINDS.map((k) => ({ value: k, label: t(`notebook.kind.${k}`) }))}
                stretch
              />
              <SearchField value={query} onChange={setQuery} placeholder={t('notebook.search')} />
              {shown.length === 0 ? (
                <Txt tone="mute">{t('notebook.noMatch')}</Txt>
              ) : (
                <Panel padded={false}>
                  {shown.map((item, i) => (
                    <NotebookRow
                      key={item.id}
                      item={item}
                      now={now}
                      aiEnabled={!!config?.ai_enabled}
                      last={i === shown.length - 1}
                      onDelete={() => setDeleting({ item, busy: false, error: '' })}
                    />
                  ))}
                </Panel>
              )}
            </>
          )}
        </View>
        <Scene height="footer" />
      </ScrollView>

      <AddToNotebook open={adding} onClose={() => setAdding(false)} />
      <ConfirmDialog
        open={!!deleting}
        danger
        busy={deleting?.busy}
        title={deleting ? t('notebook.deleteTitle', { text: deleting.item.text }) : ''}
        message={deleting?.error || t('notebook.deleteBody')}
        confirmLabel={deleting?.busy ? t('common.deleting') : t('common.delete')}
        cancelLabel={t('common.keepIt')}
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      />
    </View>
  );
}
