import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { mailApi } from '../../api/endpoints';
import { ApiError } from '../../api/client';
import type { MailThreadSummary } from '../../types';
import { useToast } from '../../context/ToastContext';
import { PageHeader } from '../../components/common/PageHeader';
import { Icon } from '../../components/common/Icon';
import { EmptyState, ErrorState, Skeleton } from '../../components/common/States';
import { MailRow } from '../../components/messaging/MailRow';
import { ComposeSheet } from '../../components/messaging/ComposeSheet';
import { cx } from '../../utils/format';

const FILTERS = [
  { id: 'all', label: 'Inbox' },
  { id: 'unread', label: 'Unread' },
  { id: 'starred', label: 'Starred' },
] as const;

/** Mailbox Home / Mailbox Home-1. */
export default function MailboxPage() {
  const toast = useToast();
  const qc = useQueryClient();
  const [filter, setFilter] = useState<'all' | 'starred' | 'unread'>('all');
  const [compose, setCompose] = useState(false);
  const list = useQuery({ queryKey: ['mail', 'list', filter], queryFn: () => mailApi.list(filter) });

  const star = useMutation({
    mutationFn: (t: MailThreadSummary) => mailApi.star(t.id, !t.starred),
    onMutate: (t) => {
      qc.setQueryData<MailThreadSummary[]>(['mail', 'list', filter], (l) => l?.map((x) => (x.id === t.id ? { ...x, starred: !t.starred } : x)));
    },
    onSettled: () => void qc.invalidateQueries({ queryKey: ['mail', 'list'] }),
    onError: (e) => toast.show(e instanceof ApiError ? e.message : 'Failed', 'error'),
  });

  return (
    <div className="page mailbox">
      <PageHeader back title="Mailbox" />
      <div className="mail-filters px" role="tablist">
        {FILTERS.map((f) => (
          <button key={f.id} role="tab" aria-selected={filter === f.id} className={cx('chip', filter === f.id && 'is-active')} onClick={() => setFilter(f.id)}>
            {f.label}
          </button>
        ))}
      </div>
      {list.isLoading && (
        <div className="px stack gap-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} h={64} />
          ))}
        </div>
      )}
      {list.isError && <ErrorState error={list.error} onRetry={() => void list.refetch()} />}
      {list.isSuccess && list.data.length === 0 && (
        <EmptyState icon="mail" title={filter === 'all' ? 'Your mailbox is empty' : `No ${filter} mail`}>
          Tickets, passes and messages from people you know arrive here.
        </EmptyState>
      )}
      <motion.ul className="mail-list" initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: 0.05 } } }}>
        {list.data?.map((t) => (
          <motion.div key={t.id} variants={{ hidden: { opacity: 0, x: -16 }, show: { opacity: 1, x: 0 } }}>
            <MailRow thread={t} onStar={(x) => star.mutate(x)} />
          </motion.div>
        ))}
      </motion.ul>
      <motion.button className="fab" aria-label="New message" whileHover={{ scale: 1.06, rotate: 90 }} whileTap={{ scale: 0.92 }} onClick={() => setCompose(true)}>
        <Icon name="plus" size={40} stroke={1.6} />
      </motion.button>
      <ComposeSheet open={compose} onClose={() => setCompose(false)} />
    </div>
  );
}
