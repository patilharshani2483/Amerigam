import { Suspense, useState } from 'react';
import { useLocation, useOutlet } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { NavDock } from '../navigation/NavDock';
import { PageTransition } from './PageTransition';
import { Composer } from '../feed/Composer';
import { AvatarPrompt } from '../profiles/AvatarPrompt';
import { usePointerFx } from '../../hooks/usePointerFx';
import { useScrollingFlag } from '../../hooks/useScrollingFlag';
import { usePressFx } from '../../hooks/usePressFx';
import { Loader } from '../common/States';

/**
 * The routed page as it was when this transition wrapper mounted. A page that is fading out keeps
 * showing itself, instead of the next page flashing inside it (which also made the page jump).
 */
function FrozenOutlet() {
  const outlet = useOutlet();
  const [page] = useState(outlet);
  return page;
}

/** Authenticated chrome: navigation + routed page with depth transitions + global composer. */
export function AppShell() {
  const location = useLocation();
  const [composing, setComposing] = useState(false);
  usePointerFx();
  useScrollingFlag();
  usePressFx();
  return (
    <div className="shell">
      <NavDock onCreate={() => setComposing(true)} />
      <main className="shell__main" id="main">
        <AnimatePresence mode="wait" initial={false}>
          <PageTransition key={location.pathname}>
            {/* a page still downloading shows its spinner here; the menu and frame stay put */}
            <Suspense fallback={<Loader />}>
              <FrozenOutlet />
            </Suspense>
          </PageTransition>
        </AnimatePresence>
      </main>
      <Composer open={composing} onClose={() => setComposing(false)} />
      <AvatarPrompt />
    </div>
  );
}
