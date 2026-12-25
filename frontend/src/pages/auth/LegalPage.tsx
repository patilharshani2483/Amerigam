import { PageHeader } from '../../components/common/PageHeader';

const TERMS = [
  ['Your account', 'You must provide accurate information, keep your password secure and are responsible for activity on your account. One person per account.'],
  ['Community conduct', 'Respect others. No harassment, hate, impersonation, spam or illegal content. Amerigam may remove content or suspend accounts that break these rules.'],
  ['Respect & ranking', 'Respect is one per member per post or comment and cannot be given to yourself. Rankings are calculated from Respect received and AP points earned.'],
  ['CAP credits', 'CAP are in-app credits used for tickets, participation fees and predictions. They have no cash value and cannot be exchanged for money.'],
  ['Competitions & tickets', 'Tickets are issued per person and must be presented at the venue. Participation is subject to each competition’s eligibility rules.'],
  ['Headlines', 'Headlines are published by Amerigam administrators only. A maximum of six headlines are live at any time.'],
];

const PRIVACY = [
  ['What we collect', 'Your email, name, username, profile images, the content you post, and your activity (Respect, comments, bookings, predictions, messages).'],
  ['How we use it', 'To run your account, show your profile and content, calculate rankings, deliver tickets and messages, and keep the platform secure.'],
  ['Google sign-in', 'If you continue with Google we receive your verified email, name and profile photo from Google. We never receive your Google password.'],
  ['Security', 'Passwords are hashed with bcrypt. Sessions use secure, HTTP-only cookies. Only you can see your mailbox and tickets.'],
  ['Your choices', 'You can edit your profile, delete posts, comments, memories and mail threads at any time.'],
];

export default function LegalPage({ kind }: { kind: 'terms' | 'privacy' }) {
  const rows = kind === 'terms' ? TERMS : PRIVACY;
  return (
    <div className="page legal">
      <PageHeader back title={kind === 'terms' ? 'Terms of Service' : 'Privacy Policy'} variant="bold" />
      <div className="px stack gap-4" style={{ maxWidth: 720, margin: '0 auto' }}>
        {rows.map(([h, p]) => (
          <section key={h} id={h === 'What we collect' ? 'collection' : undefined} className="card" style={{ padding: 20, borderRadius: 22 }}>
            <h2 className="display" style={{ fontSize: 18, marginBottom: 6 }}>
              {h}
            </h2>
            <p className="t-muted">{p}</p>
          </section>
        ))}
      </div>
    </div>
  );
}
