import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { NavDock } from '../navigation/NavDock';
import { PageTransition } from './PageTransition';
import { BrandBar } from './BrandBar';
import { Composer } from '../feed/Composer';
import { AvatarPrompt } from '../profiles/AvatarPrompt';
import { usePointerFx } from '../../hooks/usePointerFx';
import { useScrollingFlag } from '../../hooks/useScrollingFlag';

/** Authenticated chrome: navigation + routed page with depth transitions + global composer. */
export function AppShell() {
  const location = useLocation();
  const [composing, setComposing] = useState(false);
  usePointerFx();
  useScrollingFlag();
  return (
    <div className="shell">
      <NavDock onCreate={() => setComposing(true)} />
      <main className="shell__main" id="main">
        {/* home has its own header with the headline ticker */}
        {location.pathname !== '/' && <BrandBar />}
        <AnimatePresence mode="wait" initial={false}>
          <PageTransition key={location.pathname}>
            <Outlet />
          </PageTransition>
        </AnimatePresence>
      </main>
      <Composer open={composing} onClose={() => setComposing(false)} />
      <AvatarPrompt />
    </div>
  );
}
