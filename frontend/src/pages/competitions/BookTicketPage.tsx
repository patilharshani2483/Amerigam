import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { competitionApi } from '../../api/endpoints';
import { ApiError } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { announceEmail } from '../../utils/emailToast';
import { useAuth } from '../../context/AuthContext';
import { PageHeader } from '../../components/common/PageHeader';
import { SelectField, TextField } from '../../components/common/Field';
import { ErrorState, Loader } from '../../components/common/States';

/** Book Ticket: total persons, contact details, one name per person → creates the booking. */
export default function BookTicketPage() {
  const { slug = '' } = useParams();
  const { user, refresh } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const comp = useQuery({ queryKey: ['competition', slug], queryFn: () => competitionApi.get(slug) });
  const [persons, setPersons] = useState('');
  const [contactName, setContactName] = useState(user?.displayName ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [phone, setPhone] = useState('');
  const [holders, setHolders] = useState<string[]>(['']);
  const [err, setErr] = useState<ApiError | null>(null);

  const n = Number(persons) || 0;
  const price = comp.data?.ticketPriceCAP ?? 0;
  const total = n * price;
  const insufficient = !!user && total > user.credits;

  const toast = useToast();
  const book = useMutation({
    mutationFn: () => competitionApi.book(slug, { persons: n, contactName, email, phone, holders: holders.slice(0, n).map((h) => h.trim()) }),
    onSuccess: async (b) => {
      await refresh();
      void qc.invalidateQueries({ queryKey: ['competition', slug] });
      void qc.invalidateQueries({ queryKey: ['mail'] });
      announceEmail(toast.show, b.emailDelivery, 'Tickets');
      navigate(`/bookings/${b.id}`, { replace: true });
    },
    onError: (e) => setErr(e instanceof ApiError ? e : null),
  });

  return (
    <div className="page form-page">
      <PageHeader back title="Competition" />
      {comp.isLoading && <Loader />}
      {comp.isError && <ErrorState error={comp.error} />}
      {comp.data && (
        <form
          className="form-card"
          onSubmit={(e) => {
            e.preventDefault();
            setErr(null);
            if (!n) return setErr(new ApiError(422, 'V', 'Select the total number of persons', { persons: ['Select total persons'] }));
            book.mutate();
          }}
          noValidate
        >
          <h2 className="form-card__title">General Information</h2>
          <p className="t-xs t-muted form-card__sub">{comp.data.title}</p>
          <SelectField
            label="Total Person"
            placeholder="Total Person"
            value={persons}
            onChange={(e) => {
              setPersons(e.target.value);
              const k = Number(e.target.value);
              setHolders((h) => Array.from({ length: Math.max(1, k) }, (_, i) => h[i] ?? ''));
            }}
            options={Array.from({ length: Math.min(10, comp.data.seatsLeft ?? 10) }, (_, i) => ({ value: String(i + 1), label: `${i + 1} ${i ? 'Persons' : 'Person'}` }))}
            error={err?.field('persons')}
          />
          <TextField label="Your Name" value={contactName} onChange={(e) => setContactName(e.target.value)} autoComplete="name" error={err?.field('contactName')} />
          <TextField label="Your email Id" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" error={err?.field('email')} />
          <TextField label="Your Phone Number" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" error={err?.field('phone')} />
          {/* exactly one name field per selected person (one field before a number is chosen) */}
          {holders.slice(0, Math.max(1, n)).map((h, i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
              <TextField
                label={`Person ${i + 1}`}
                value={h}
                placeholder={i === 0 && contactName ? `Person 1 (${contactName})` : `Person ${i + 1}`}
                onChange={(e) => setHolders((list) => list.map((x, j) => (j === i ? e.target.value : x)))}
              />
            </motion.div>
          ))}
          {n > 0 && (
            <div className={insufficient ? 'summary summary--warn' : 'summary'}>
              <span>
                {n} × {price} CAP
              </span>
              <b>{total} CAP</b>
              <span className="t-xs t-muted">Wallet: {user?.credits.toLocaleString()} CAP</span>
            </div>
          )}
          {err && !err.details && <p className="field__error">{err.message}</p>}
          <button className="btn btn--accent btn--sm form-card__next" disabled={book.isPending || insufficient}>
            {book.isPending ? <span className="spinner spinner--sm" /> : 'Next'}
          </button>
        </form>
      )}
    </div>
  );
}
