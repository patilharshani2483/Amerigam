import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminApi, competitionApi } from '../../api/endpoints';
import { ApiError } from '../../api/client';
import type { Headline } from '../../types';
import { useToast } from '../../context/ToastContext';
import { PageHeader } from '../../components/common/PageHeader';
import { Icon } from '../../components/common/Icon';
import { SmartImage } from '../../components/common/SmartImage';
import { Sheet } from '../../components/common/Sheet';
import { TextField } from '../../components/common/Field';
import { Avatar } from '../../components/common/Avatar';
import { ErrorState, Loader } from '../../components/common/States';
import { AnimatedCounter } from '../../components/animations/AnimatedCounter';
import { useDebounce } from '../../hooks/useDebounce';
import { cx } from '../../utils/format';

type Tab = 'headlines' | 'users' | 'predictions';

/** Admin console: headline publishing (max 6 live), members & roles, prediction settlement. */
export default function AdminPage() {
  const [tab, setTab] = useState<Tab>('headlines');
  const stats = useQuery({ queryKey: ['admin', 'stats'], queryFn: adminApi.stats });
  return (
    <div className="page admin">
      <PageHeader back title="Admin" variant="bold" />
      <div className="px">
        {stats.data && (
          <div className="admin-stats">
            {Object.entries(stats.data).map(([k, v]) => (
              <div key={k} className="card">
                <b className="display">
                  <AnimatedCounter value={v} />
                </b>
                <span className="t-xs t-muted">{k.replace(/([A-Z])/g, ' $1').toLowerCase()}</span>
              </div>
            ))}
          </div>
        )}
        <div className="mail-filters" style={{ paddingInline: 0 }}>
          {(['headlines', 'users', 'predictions'] as Tab[]).map((t) => (
            <button key={t} className={cx('chip', tab === t && 'is-active')} onClick={() => setTab(t)}>
              {t[0].toUpperCase() + t.slice(1)}
            </button>
          ))}
        </div>
        {tab === 'headlines' && <HeadlinesAdmin />}
        {tab === 'users' && <UsersAdmin />}
        {tab === 'predictions' && <PredictionsAdmin />}
      </div>
    </div>
  );
}

function HeadlinesAdmin() {
  const toast = useToast();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['admin', 'headlines'], queryFn: adminApi.headlines });
  const [editing, setEditing] = useState<Partial<Headline> | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [err, setErr] = useState<ApiError | null>(null);
  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ['admin'] });
    void qc.invalidateQueries({ queryKey: ['headlines'] });
  };
  const fail = (e: unknown) => toast.show(e instanceof ApiError ? e.message : 'Failed', 'error');

  const save = useMutation({
    mutationFn: () => {
      const v = { title: editing!.title, subtitle: editing!.subtitle ?? '', linkUrl: editing!.linkUrl ?? '', mediaUrl: editing!.mediaUrl ?? '', position: editing!.position ?? 0, active: editing!.active ?? true, image: file ?? undefined };
      return editing!.id ? adminApi.updateHeadline(editing!.id, v) : adminApi.createHeadline(v);
    },
    onSuccess: () => {
      toast.show('Headline saved', 'success');
      setEditing(null);
      setFile(null);
      refresh();
    },
    onError: (e) => setErr(e instanceof ApiError ? e : null),
  });
  const toggle = useMutation({ mutationFn: (h: Headline) => adminApi.updateHeadline(h.id, { active: !h.active }), onSuccess: refresh, onError: fail });
  const del = useMutation({ mutationFn: (id: string) => adminApi.deleteHeadline(id), onSuccess: refresh, onError: fail });

  if (q.isLoading) return <Loader />;
  if (q.isError) return <ErrorState error={q.error} />;
  const live = q.data!.items.filter((h) => h.active).length;
  return (
    <div className="stack gap-3">
      <div className="row gap-2">
        <span className="t-sm t-muted grow">
          {live} / {q.data!.maxActive} headlines live
        </span>
        <button className="btn btn--accent btn--sm" onClick={() => { setErr(null); setEditing({ active: live < q.data!.maxActive, position: q.data!.items.length }); }}>
          <Icon name="plus" size={16} stroke={2.2} /> New headline
        </button>
      </div>
      {q.data!.items.map((h) => (
        <div key={h.id} className={cx('admin-row card', !h.active && 'is-off')}>
          <SmartImage src={h.imageUrl} alt="" className="admin-row__img" />
          <div className="grow" style={{ minWidth: 0 }}>
            <b className="ellipsis" style={{ display: 'block' }}>{h.title}</b>
            <span className="t-xs t-muted">#{h.position} · {h.active ? 'Live' : 'Hidden'}</span>
          </div>
          <button className="btn btn--sm btn--surface" onClick={() => toggle.mutate(h)}>{h.active ? 'Hide' : 'Publish'}</button>
          <button className="icon-btn icon-btn--sm" onClick={() => { setErr(null); setEditing(h); }} aria-label="Edit">
            <Icon name="edit" size={18} />
          </button>
          <button className="icon-btn icon-btn--sm t-accent" onClick={() => confirm('Delete this headline?') && del.mutate(h.id)} aria-label="Delete">
            <Icon name="trash" size={18} />
          </button>
        </div>
      ))}
      <Sheet open={!!editing} onClose={() => setEditing(null)} title={editing?.id ? 'Edit headline' : 'New headline'}>
        {editing && (
          <form className="stack gap-3" onSubmit={(e) => { e.preventDefault(); setErr(null); save.mutate(); }}>
            <label className="upload-drop">
              {file ? <img src={URL.createObjectURL(file)} alt="" /> : editing.imageUrl ? <img src={editing.imageUrl} alt="" /> : (<><Icon name="image" size={30} /><span>Headline image</span></>)}
              <input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
            </label>
            <TextField label="Title" hideLabel={false} value={editing.title ?? ''} onChange={(e) => setEditing({ ...editing, title: e.target.value })} error={err?.field('title')} />
            <TextField label="Subtitle" hideLabel={false} value={editing.subtitle ?? ''} onChange={(e) => setEditing({ ...editing, subtitle: e.target.value })} />
            <TextField label="Video URL (Watch Now)" hideLabel={false} value={editing.mediaUrl ?? ''} onChange={(e) => setEditing({ ...editing, mediaUrl: e.target.value })} error={err?.field('mediaUrl')} />
            <TextField label="Story link" hideLabel={false} value={editing.linkUrl ?? ''} onChange={(e) => setEditing({ ...editing, linkUrl: e.target.value })} error={err?.field('linkUrl')} />
            <div className="row gap-3">
              <TextField label="Position" hideLabel={false} type="number" min={0} value={editing.position ?? 0} onChange={(e) => setEditing({ ...editing, position: Number(e.target.value) })} />
              <label className="checkbox" style={{ marginTop: 24 }}>
                <input type="checkbox" checked={editing.active ?? true} onChange={(e) => setEditing({ ...editing, active: e.target.checked })} /> Live
              </label>
            </div>
            {err && !err.details && <p className="field__error">{err.message}</p>}
            <button className="btn btn--accent btn--block" disabled={save.isPending || !editing.title || (!file && !editing.imageUrl)}>
              {save.isPending ? <span className="spinner spinner--sm" /> : 'Save headline'}
            </button>
          </form>
        )}
      </Sheet>
    </div>
  );
}

function UsersAdmin() {
  const toast = useToast();
  const qc = useQueryClient();
  const [q, setQ] = useState('');
  const dq = useDebounce(q);
  const users = useQuery({ queryKey: ['admin', 'users', dq], queryFn: () => adminApi.users(dq) });
  const update = useMutation({
    mutationFn: ({ id, v }: { id: string; v: { role?: string; verified?: boolean; creditsDelta?: number } }) => adminApi.updateUser(id, v),
    onSuccess: () => {
      toast.show('Member updated', 'success');
      void qc.invalidateQueries({ queryKey: ['admin', 'users'] });
    },
    onError: (e) => toast.show(e instanceof ApiError ? e.message : 'Failed', 'error'),
  });
  return (
    <div className="stack gap-3">
      <input className="input" placeholder="Search members" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search members" />
      {users.isLoading && <Loader />}
      {users.data?.map((u) => (
        <div key={u.id} className="admin-row card">
          <Avatar src={u.avatarUrl} name={u.displayName} size={40} />
          <div className="grow" style={{ minWidth: 0 }}>
            <b className="ellipsis" style={{ display: 'block' }}>{u.displayName}</b>
            <span className="t-xs t-muted ellipsis" style={{ display: 'block' }}>@{u.username} · {u.credits} CAP · {u.respectCount} Respect</span>
          </div>
          <button className={cx('btn btn--sm', u.verified ? 'btn--accent' : 'btn--surface')} onClick={() => update.mutate({ id: u.id, v: { verified: !u.verified } })}>
            {u.verified ? 'Verified' : 'Verify'}
          </button>
          <select className="select" style={{ width: 110, minHeight: 34 }} value={u.role} onChange={(e) => update.mutate({ id: u.id, v: { role: e.target.value } })} aria-label="Role">
            <option value="USER">User</option>
            <option value="ADMIN">Admin</option>
          </select>
          <button className="btn btn--sm btn--surface" onClick={() => update.mutate({ id: u.id, v: { creditsDelta: 500 } })} title="Grant 500 CAP">
            +500
          </button>
        </div>
      ))}
    </div>
  );
}

function PredictionsAdmin() {
  const toast = useToast();
  const qc = useQueryClient();
  const markets = useQuery({ queryKey: ['markets'], queryFn: competitionApi.markets });
  const [form, setForm] = useState({ title: '', sideA: '', sideB: '', closesAt: '' });
  const create = useMutation({
    mutationFn: () => adminApi.createMarket({ ...form, closesAt: new Date(form.closesAt).toISOString() }),
    onSuccess: () => {
      toast.show('Prediction opened', 'success');
      setForm({ title: '', sideA: '', sideB: '', closesAt: '' });
      void qc.invalidateQueries({ queryKey: ['markets'] });
    },
    onError: (e) => toast.show(e instanceof ApiError ? e.message : 'Failed', 'error'),
  });
  const resolve = useMutation({
    mutationFn: ({ id, r }: { id: string; r: 'A' | 'B' }) => adminApi.resolveMarket(id, r),
    onSuccess: () => {
      toast.show('Prediction settled and paid out', 'success');
      void qc.invalidateQueries({ queryKey: ['markets'] });
    },
    onError: (e) => toast.show(e instanceof ApiError ? e.message : 'Failed', 'error'),
  });
  return (
    <div className="stack gap-3">
      <form className="card stack gap-2" style={{ padding: 16 }} onSubmit={(e) => { e.preventDefault(); create.mutate(); }}>
        <b>Open a prediction</b>
        <input className="input" placeholder="Title (e.g. France vs Argentina)" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        <div className="row gap-2">
          <input className="input" placeholder="Side A" value={form.sideA} onChange={(e) => setForm({ ...form, sideA: e.target.value })} />
          <input className="input" placeholder="Side B" value={form.sideB} onChange={(e) => setForm({ ...form, sideB: e.target.value })} />
        </div>
        <input className="input" type="datetime-local" value={form.closesAt} onChange={(e) => setForm({ ...form, closesAt: e.target.value })} aria-label="Closes at" />
        <button className="btn btn--accent btn--sm" disabled={create.isPending || !form.title || !form.sideA || !form.sideB || !form.closesAt}>Open</button>
      </form>
      {markets.data?.map((m) => (
        <div key={m.id} className="admin-row card">
          <div className="grow">
            <b>{m.title}</b>
            <span className="t-xs t-muted" style={{ display: 'block' }}>
              {m.totals.A} vs {m.totals.B} · pool {m.totals.poolCAP} CAP {m.result ? `· settled (${m.result === 'A' ? m.sideA : m.sideB})` : ''}
            </span>
          </div>
          {!m.result && (
            <>
              <button className="btn btn--sm btn--surface" onClick={() => confirm(`Settle: ${m.sideA} won?`) && resolve.mutate({ id: m.id, r: 'A' })}>{m.sideA} won</button>
              <button className="btn btn--sm btn--surface" onClick={() => confirm(`Settle: ${m.sideB} won?`) && resolve.mutate({ id: m.id, r: 'B' })}>{m.sideB} won</button>
            </>
          )}
        </div>
      ))}
    </div>
  );
}
