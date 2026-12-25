import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { competitionApi } from '../../api/endpoints';
import { PageHeader } from '../../components/common/PageHeader';
import { ErrorState, Loader } from '../../components/common/States';
import { ParticipantPass } from '../../components/competitions/ParticipantPass';
import { TiltCard } from '../../components/animations/TiltCard';
import { Icon } from '../../components/common/Icon';

export default function ParticipationPassPage() {
  const { id = '' } = useParams();
  const q = useQuery({ queryKey: ['participation', id], queryFn: () => competitionApi.participation(id) });
  const p = q.data;
  return (
    <div className="page preview-page">
      <PageHeader back title="Participant Pass" />
      {q.isLoading && <Loader />}
      {q.isError && <ErrorState error={q.error} />}
      {p && (
        <motion.div className="preview-page__one" initial={{ opacity: 0, y: 40, rotateX: 20 }} animate={{ opacity: 1, y: 0, rotateX: 0 }} transition={{ type: 'spring', stiffness: 140, damping: 18 }} style={{ transformPerspective: 1200 }}>
          <div className="pass-status">
            <Icon name="check-circle" size={20} /> Participation {p.status.toLowerCase()}
          </div>
          <TiltCard max={8} className="preview-page__tilt">
            <ParticipantPass code={p.code} event={p.competition.title} posterUrl={p.competition.posterUrl} playerName={p.fullName} match={p.type === 'TEAM' ? p.teamName ?? 'Team' : 'Individual'} startsAt={p.competition.startsAt} venue={p.competition.venue} />
          </TiltCard>
        </motion.div>
      )}
      {p && (
        <Link className="btn btn--accent btn--sm page-next" to="/mailbox">
          Next
        </Link>
      )}
    </div>
  );
}
