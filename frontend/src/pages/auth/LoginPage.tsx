import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { authApi } from '../../api/endpoints';
import { ApiError } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { TextField } from '../../components/common/Field';
import { Icon } from '../../components/common/Icon';
import { GenderPicker, type GenderChoice } from '../../components/common/GenderPicker';
import { LogoMark } from '../../components/common/Logo';

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined;

type Step = 'email' | 'password' | 'register';

const COLLAGE = [
  { src: '/assets/images/login/login-racing-cars.jpg', cls: 'c1', depth: 0.6, rot: -4 },
  { src: '/assets/images/login/login-f1-poster.jpg', cls: 'c2', depth: 1.2, rot: 0 },
  { src: '/assets/images/login/login-statue.jpg', cls: 'c3', depth: 0.4, rot: 3 },
  { src: '/assets/images/login/login-discipline.jpg', cls: 'c4', depth: 0.9, rot: -2 },
  { src: '/assets/images/login/login-focus.jpg', cls: 'c5', depth: 0.7, rot: 4 },
];

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (o: { client_id: string; callback: (r: { credential: string }) => void; ux_mode?: string }) => void;
          renderButton: (el: HTMLElement, o: Record<string, unknown>) => void;
        };
      };
    };
  }
}

export default function LoginPage() {
  const { user, setUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? '/';
  const reduce = useReducedMotion();

  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [accept, setAccept] = useState(false);
  const [gender, setGender] = useState<GenderChoice | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const [notice, setNotice] = useState('');
  const googleRef = useRef<HTMLDivElement>(null);
  const config = useQuery({ queryKey: ['auth-config'], queryFn: authApi.config, staleTime: Infinity });
  const googleReady = !!GOOGLE_CLIENT_ID && config.data?.googleEnabled;

  // Pointer parallax for the collage
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 90, damping: 20 });
  const sy = useSpring(my, { stiffness: 90, damping: 20 });

  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

  // Google Identity Services button
  useEffect(() => {
    if (!googleReady || !googleRef.current) return;
    const render = () => {
      if (!window.google || !googleRef.current) return;
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID!,
        callback: async ({ credential }) => {
          setBusy(true);
          setError(null);
          try {
            const { user } = await authApi.google(credential);
            setUser(user);
            navigate(from, { replace: true });
          } catch (e) {
            setError(e instanceof ApiError ? e : new ApiError(0, 'ERR', 'Google sign-in failed'));
          } finally {
            setBusy(false);
          }
        },
      });
      window.google.accounts.id.renderButton(googleRef.current, {
        theme: 'filled_black',
        size: 'large',
        shape: 'pill',
        text: 'continue_with',
        width: Math.min(googleRef.current.clientWidth || 360, 400),
        logo_alignment: 'left',
      });
    };
    if (window.google) return render();
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.onload = render;
    document.head.appendChild(s);
  }, [googleReady, step, from, navigate, setUser]);

  if (user) return <Navigate to={from} replace />;

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice('');
    setBusy(true);
    try {
      if (step === 'email') {
        const r = await authApi.checkEmail(email.trim());
        if (r.exists && r.hasPassword) setStep('password');
        else if (r.exists && r.google) setNotice('This account signs in with Google. Use “Continue with Google”.');
        else {
          setUsername(email.trim().split('@')[0].toLowerCase().replace(/[^a-z0-9._]/g, '').slice(0, 24));
          setStep('register');
        }
      } else if (step === 'password') {
        const { user } = await authApi.login(email.trim(), password);
        setUser(user);
        navigate(from, { replace: true });
      } else {
        if (!gender) {
          setError(new ApiError(422, 'GENDER', 'Choose Female, Male or Prefer not to say'));
          return;
        }
        if (!accept) {
          setError(new ApiError(422, 'TERMS', 'Please accept the Terms of Service to continue'));
          return;
        }
        const { user } = await authApi.register({ email: email.trim(), password, displayName, username, gender, acceptTerms: true });
        setUser(user);
        navigate('/', { replace: true });
      }
    } catch (err) {
      setError(err instanceof ApiError ? err : new ApiError(0, 'ERR', 'Something went wrong'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="login"
      onPointerMove={(e) => {
        if (reduce) return;
        mx.set(e.clientX / window.innerWidth - 0.5);
        my.set(e.clientY / window.innerHeight - 0.5);
      }}
    >
      <div className="login__collage" aria-hidden>
        {COLLAGE.map((c, i) => (
          <CollageCard key={c.src} {...c} index={i} sx={sx} sy={sy} />
        ))}
      </div>

      <motion.div className="login__panel" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}>
        <motion.div initial={{ scale: 0.4, rotate: -40, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={{ delay: 0.5, type: 'spring', stiffness: 200, damping: 14 }}>
          <LogoMark size={44} />
        </motion.div>
        <h1 className="login__title">
          {step === 'register' ? (
            <>Join Amerigam</>
          ) : (
            <>
              Create a life
              <br />
              you love
            </>
          )}
        </h1>

        <form className="login__form" onSubmit={onSubmit} noValidate>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={step} className={step === 'register' ? 'stack gap-3 login__fields login__fields--register' : 'stack gap-3 login__fields'} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.25 }}>
              <label className="login__email">
                <span>Email</span>
                <input
                  type="email"
                  autoComplete="email"
                  placeholder="Enter your email address"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (step !== 'email') setStep('email');
                  }}
                  aria-invalid={!!error?.field('email')}
                  required
                />
              </label>

              {step === 'register' && (
                <>
                  <TextField label="Your name" placeholder="Your name" value={displayName} onChange={(e) => setDisplayName(e.target.value)} autoComplete="name" error={error?.field('displayName')} required />
                  <TextField
                    label="Username"
                    placeholder="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value.toLowerCase())}
                    autoComplete="username"
                    error={error?.code === 'USERNAME_TAKEN' ? error.message : error?.field('username')}
                    trailing={<span className="field-prefix">@</span>}
                    required
                  />
                  <GenderPicker value={gender} onChange={setGender} compact />
                </>
              )}

              {step !== 'email' && (
                <TextField
                  label="Password"
                  type={showPw ? 'text' : 'password'}
                  placeholder={step === 'register' ? 'Create a password (8+ chars, letters & numbers)' : 'Password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete={step === 'register' ? 'new-password' : 'current-password'}
                  autoFocus
                  error={error?.field('password')}
                  trailing={
                    <button type="button" className="field-eye" onClick={() => setShowPw((v) => !v)} aria-label={showPw ? 'Hide password' : 'Show password'}>
                      <Icon name={showPw ? 'eye-off' : 'eye'} size={20} />
                    </button>
                  }
                />
              )}

              {step === 'register' && (
                <label className="checkbox">
                  <input type="checkbox" checked={accept} onChange={(e) => setAccept(e.target.checked)} />
                  <span>
                    I agree to Amerigam’s{' '}
                    <Link to="/terms" target="_blank">
                      Terms of Service
                    </Link>{' '}
                    and have read the{' '}
                    <Link to="/privacy" target="_blank">
                      Privacy Policy
                    </Link>
                    .
                  </span>
                </label>
              )}
            </motion.div>
          </AnimatePresence>

          {error && !error.details && error.code !== 'USERNAME_TAKEN' && (
            <p className="login__error" role="alert">
              <Icon name="alert" size={16} /> {error.message}
            </p>
          )}
          {notice && <p className="login__notice">{notice}</p>}

          <button className="btn btn--lg btn--block login__continue" disabled={busy || !emailValid || (step === 'password' && !password)} data-ready={emailValid}>
            {busy ? <span className="spinner spinner--sm" /> : step === 'password' ? 'Log in' : step === 'register' ? 'Create account' : 'Continue'}
          </button>
          {step !== 'email' && (
            <button type="button" className="login__back t-sm t-muted" onClick={() => { setStep('email'); setPassword(''); setError(null); }}>
              Use a different email
            </button>
          )}
        </form>

        <div className="login__or">Or</div>
        {googleReady ? (
          <div className="login__google-host" ref={googleRef} />
        ) : (
          <button type="button" className="btn btn--lg btn--block btn--ghost login__google" disabled title="Google sign-in becomes available once a Google OAuth client ID is configured">
            <Icon name="google" size={30} stroke={0} />
            <span className="grow">Continue with Google</span>
          </button>
        )}
        {!googleReady && config.isSuccess && <p className="t-xs t-faint t-center">Google sign-in isn’t configured on this server yet.</p>}

        <p className="login__legal">
          By continuing, you agree to Amerigam’s <Link to="/terms">Terms of Service</Link> and acknowledge that you’ve read our <Link to="/privacy">Privacy Policy</Link>. <Link to="/privacy#collection">Notice at collection</Link>.
        </p>
      </motion.div>
    </div>
  );
}

function CollageCard({ src, cls, depth, rot, index, sx, sy }: { src: string; cls: string; depth: number; rot: number; index: number; sx: ReturnType<typeof useSpring>; sy: ReturnType<typeof useSpring> }) {
  const x = useTransform(sx, (v) => v * depth * -40);
  const y = useTransform(sy, (v) => v * depth * -30);
  const rotateY = useTransform(sx, (v) => v * depth * 16);
  const rotateX = useTransform(sy, (v) => v * depth * -12);
  return (
    <motion.div
      className={`login__card ${cls}`}
      style={{ x, y, rotateX, rotateY, rotate: rot }}
      initial={{ opacity: 0, scale: 0.8, z: -200 }}
      animate={{ opacity: 1, scale: 1, z: 0 }}
      transition={{ delay: 0.08 * index, duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
    >
      <img src={src} alt="" draggable={false} className="float" style={{ animationDelay: `${-index * 1.3}s` }} />
    </motion.div>
  );
}
