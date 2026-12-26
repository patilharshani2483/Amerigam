import { useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import { competitionApi } from '../../api/endpoints';
import { ApiError } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { announceEmail } from '../../utils/emailToast';
import { useAuth } from '../../context/AuthContext';
import { PageHeader } from '../../components/common/PageHeader';
import { TextField } from '../../components/common/Field';
import { Icon } from '../../components/common/Icon';
import { ErrorState, Loader } from '../../components/common/States';
import { cx } from '../../utils/format';

/** Participation: name, age/city/state, contact, participation type dropdown (Individual / Team). */
export default function ParticipatePage() {
  const { slug = '' } = useParams();
  const { user, refresh } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const comp = useQuery({ queryKey: ['competition', slug], queryFn: () => competitionApi.get(slug) });
  const [v, setV] = useState({ fullName: user?.displayName ?? '', age: '', city: '', state: '', email: user?.email ?? '', phone: '', type: '', teamName: '' });
  const [typeOpen, setTypeOpen] = useState(false);
  const [err, setErr] = useState<ApiError | null>(null);
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement>) => setV((s) => ({ ...s, [k]: e.target.value }));

  const toast = useToast();
  const submit = useMutation({
    mutationFn: () => competitionApi.participate(slug, { ...v, age: Number(v.age), teamName: v.type === 'TEAM' ? v.teamName : undefined }),
    onSuccess: async (p) => {
      await refresh();
      void qc.invalidateQueries({ queryKey: ['competition', slug] });
      void qc.invalidateQueries({ queryKey: ['mail'] });
      announceEmail(toast.show, p.emailDelivery, 'Pass details');
      navigate(`/participations/${p.id}`, { replace: true });
    },
    onError: (e) => setErr(e instanceof ApiError ? e : null),
  });

  if (comp.data?.participation) return <Navigate to={`/participations/${comp.data.participation.id}`} replace />;

  return (
    <div className="page form-page">
      <PageHeader back title="Competition" />
      {comp.isLoading && <Loader />}
      {comp.isError && <ErrorState error={comp.error} />}
      {comp.data && (
        <form
          className="form-card"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            setErr(null);
            submit.mutate();
          }}
        >
          <h2 className="form-card__title">General Information</h2>
          <p className="t-xs t-muted form-card__sub">
            {comp.data.title}
            {comp.data.participationFeeCAP > 0 ? ` · Entry ${comp.data.participationFeeCAP} CAP` : ' · Free entry'}
          </p>
          <TextField label="Your Name" value={v.fullName} onChange={set('fullName')} error={err?.field('fullName')} autoComplete="name" />
          <div className="form-trio">
            <TextField label="Age" inputMode="numeric" value={v.age} onChange={set('age')} error={err?.field('age')} />
            <TextField label="City" value={v.city} onChange={set('city')} error={err?.field('city')} autoComplete="address-level2" />
            <TextField label="State" value={v.state} onChange={set('state')} error={err?.field('state')} autoComplete="address-level1" />
          </div>
          <TextField label="Your email Id" type="email" value={v.email} onChange={set('email')} error={err?.field('email')} autoComplete="email" />
          <TextField label="Your Phone Number" type="tel" value={v.phone} onChange={set('phone')} error={err?.field('phone')} autoComplete="tel" />

          <div className="field">
            <button type="button" className="input dropdown-trigger" aria-haspopup="listbox" aria-expanded={typeOpen} onClick={() => setTypeOpen((o) => !o)} aria-invalid={!!err?.field('type')}>
              <span className={cx(!v.type && 't-faint')}>{v.type ? (v.type === 'TEAM' ? 'Team' : 'Individual') : 'Participation type'}</span>
              <Icon name="chevron-down" size={20} stroke={1.3} />
            </button>
            <AnimatePresence>
              {typeOpen && (
                <motion.ul className="dropdown" role="listbox" initial={{ opacity: 0, y: -6, scaleY: 0.9 }} animate={{ opacity: 1, y: 0, scaleY: 1 }} exit={{ opacity: 0, y: -6 }}>
                  {[
                    ['INDIVIDUAL', 'Individual'],
                    ['TEAM', 'Team'],
                  ].map(([val, label]) => (
                    <li key={val}>
                      <button
                        type="button"
                        role="option"
                        aria-selected={v.type === val}
                        onClick={() => {
                          setV((s) => ({ ...s, type: val }));
                          setTypeOpen(false);
                        }}
                      >
                        {label}
                      </button>
                    </li>
                  ))}
                </motion.ul>
              )}
            </AnimatePresence>
            {err?.field('type') && <span className="field__error">{err.field('type')}</span>}
          </div>
          {v.type === 'TEAM' && <TextField label="Team name" value={v.teamName} onChange={set('teamName')} error={err?.field('teamName')} />}
          {err && !err.details && <p className="field__error">{err.message}</p>}
          <button className="btn btn--accent btn--sm form-card__next" disabled={submit.isPending}>
            {submit.isPending ? <span className="spinner spinner--sm" /> : 'Next'}
          </button>
        </form>
      )}
    </div>
  );
}
