import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import { competitionApi } from '../../api/endpoints';
import { ApiError } from '../../api/client';
import type { PredictionMarket, PublicUser } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { PageHeader } from '../../components/common/PageHeader';
import { Avatar } from '../../components/common/Avatar';
import { SmartImage } from '../../components/common/SmartImage';
import { Sheet } from '../../components/common/Sheet';
import { EmptyState, ErrorState, Loader } from '../../components/common/States';
import { AnimatedCounter } from '../../components/animations/AnimatedCounter';
import { Icon } from '../../components/common/Icon';
import { cx, longDate } from '../../utils/format';

/** Prediction 1: two sides split by a vertical line, live pick counts, who picked what, CAP wallet. */
export default function PredictPage() {
  const { user, refresh } = useAuth();
  const toast = useToast();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const markets = useQuery({ queryKey: ['markets'], queryFn: competitionApi.markets });
  const [index, setIndex] = useState(0);
  const [pick, setPick] = useState<'A' | 'B' | null>(null);
  const [stake, setStake] = useState(50);
  const list = markets.data ?? [];
  const m = list[index];

  const place = useMutation({
    mutationFn: () => competitionApi.predict(m!.id, pick!, stake),
    onSuccess: async () => {
      toast.show('Prediction placed. Good luck!', 'success');
      setPick(null);
      await refresh();
      void qc.invalidateQueries({ queryKey: ['markets'] });
    },
    onError: (e) => toast.show(e instanceof ApiError ? e.message : 'Could not place prediction', 'error'),
  });

  const choose = (side: 'A' | 'B') => {
    if (!user) return navigate('/login');
    if (!m?.open || m.mine) return;
    setStake(m.stakeCAP);
    setPick(side);
  };

  return (
    <div className="page predict">
      <PageHeader
        back
        title="Predict"
        right={
          user && (
            <span className="wallet-pill" title="Your CAP wallet">
              <AnimatedCounter value={user.credits} /> CAP
            </span>
          )
        }
      />
      {markets.isLoading && <Loader />}
      {markets.isError && <ErrorState error={markets.error} onRetry={() => void markets.refetch()} />}
      {markets.isSuccess && list.length === 0 && <EmptyState icon="respect" title="No predictions open">New matches appear here before kick-off.</EmptyState>}
      {m && (
        <>
          {list.length > 1 && (
            <div className="market-tabs no-scrollbar px">
              {list.map((x, i) => (
                <button key={x.id} className={cx('chip', i === index && 'is-active')} onClick={() => setIndex(i)}>
                  {x.title}
                </button>
              ))}
            </div>
          )}
          <p className="t-center t-xs t-muted predict__meta">
            {m.result ? `Final · ${m.result === 'A' ? m.sideA : m.sideB} won` : m.open ? `Closes ${longDate(m.closesAt)} · Pool ${m.totals.poolCAP} CAP` : 'Closed'}
            {m.competition && (
              <>
                {' · '}
                <Link to={`/competitions/${m.competition.slug}`} className="mention">
                  {m.competition.title}
                </Link>
              </>
            )}
          </p>
          <AnimatePresence mode="wait">
            <motion.div key={m.id} className="predict__arena" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }}>
              <Side m={m} side="A" onPick={choose} />
              <motion.span className="predict__line" initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }} />
              <Side m={m} side="B" onPick={choose} />
            </motion.div>
          </AnimatePresence>
        </>
      )}

      <Sheet open={!!pick && !!m} onClose={() => setPick(null)} title="Confirm prediction">
        {m && pick && (
          <div className="stack gap-4">
            <p>
              You’re predicting <b>{pick === 'A' ? m.sideA : m.sideB}</b> to win <span className="t-muted">({m.title})</span>.
            </p>
            <label className="stack gap-2">
              <span className="t-sm t-muted">Stake: {stake} CAP</span>
              <input type="range" min={10} max={Math.max(10, Math.min(500, user?.credits ?? 10))} step={10} value={stake} onChange={(e) => setStake(Number(e.target.value))} className="range" />
            </label>
            <p className="t-xs t-muted">Winners share the whole pool in proportion to their stake and earn 10 AP.</p>
            <button className="btn btn--accent btn--block" disabled={place.isPending || (user?.credits ?? 0) < stake} onClick={() => place.mutate()}>
              {place.isPending ? <span className="spinner spinner--sm" /> : `Place ${stake} CAP`}
            </button>
          </div>
        )}
      </Sheet>
    </div>
  );
}

function Side({ m, side, onPick }: { m: PredictionMarket; side: 'A' | 'B'; onPick: (s: 'A' | 'B') => void }) {
  const name = side === 'A' ? m.sideA : m.sideB;
  const logo = side === 'A' ? m.logoA : m.logoB;
  const pickers: PublicUser[] = m.pickers[side];
  const mine = m.mine?.pick === side;
  const won = m.result === side;
  return (
    <div className={cx('predict__side', mine && 'is-mine', won && 'is-won')}>
      <motion.button className="predict__team" onClick={() => onPick(side)} disabled={!m.open || !!m.mine} whileHover={{ y: -4, rotateX: 8 }} whileTap={{ scale: 0.95 }} style={{ transformPerspective: 600 }} aria-label={`Predict ${name}`}>
        {logo ? <SmartImage src={logo} alt={name} fit="contain" className="predict__logo" /> : <span className="predict__mono display">{name.slice(0, 2).toUpperCase()}</span>}
        <span className="predict__name">{name}</span>
        <span className="predict__count display">
          <AnimatedCounter value={m.totals[side]} />
        </span>
        {mine && (
          <span className="chip predict__mine">
            <Icon name="check" size={14} stroke={2.6} /> Your pick · {m.mine!.stakeCAP} CAP
          </span>
        )}
        {won && <span className="chip predict__mine">Winner</span>}
      </motion.button>
      <ul className="predict__pickers">
        {pickers.map((u, i) => (
          <motion.li key={u.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 + i * 0.06 }}>
            <Link to={`/u/${u.username}`}>
              <Avatar src={u.avatarUrl} name={u.displayName} size={38} />
              <span className="ellipsis">{u.displayName}</span>
            </Link>
          </motion.li>
        ))}
      </ul>
    </div>
  );
}
