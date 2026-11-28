/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { X } from 'lucide-react';
import { AuthProvider } from './context/AuthContext';
import { ReWearProvider, useReWear } from './context/ReWearContext';
import { Navbar } from './components/Navbar';
import { LandingPage } from './components/LandingPage';
import { DashboardView } from './components/DashboardView';
import { WardrobeStudio } from './components/WardrobeStudio';
import { AIStyleLab } from './components/AIStyleLab';
import { ReWearAssistant } from './components/ReWearAssistant';
import { GapFinderView } from './components/GapFinderView';
import { ThriftHubView } from './components/ThriftHubView';
import { RentalMarketplaceView } from './components/RentalMarketplaceView';
import { SellAndEarningsView } from './components/SellAndEarningsView';
import { StyleDNAAndTryOnView } from './components/StyleDNAAndTryOnView';
import { PlannerAndSocialView } from './components/PlannerAndSocialView';
import { SustainabilityAndPortalsView } from './components/SustainabilityAndPortalsView';
import { CartCheckoutDrawer } from './components/CartCheckoutDrawer';
import { OnboardingModal } from './components/OnboardingModal';
import { AuthModal } from './components/AuthModal';
import { InvestorDemoGuide } from './components/InvestorDemoGuide';
import { OfflineIndicator } from './components/PWAInstallUI';
import { EDITORIAL_EASE } from './components/MotionPrimitives';

const ToastStack: React.FC = () => {
  const { toasts, dismissToast } = useReWear();

  return (
    <div
      aria-live="polite"
      className="fixed bottom-5 right-5 z-[60] flex flex-col gap-2 w-80 max-w-[calc(100vw-2rem)] pointer-events-none"
    >
      <AnimatePresence initial={false}>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            layout
            initial={{ opacity: 0, x: 28, scale: 0.96 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 24, scale: 0.96 }}
            transition={{ duration: 0.22, ease: EDITORIAL_EASE }}
            className="pointer-events-auto rounded-xl bg-[#123C32]/96 backdrop-blur-md text-[#F8F7F4] border border-[#C5A46D]/35 shadow-2xl px-4 py-3 flex items-start justify-between gap-3"
          >
            <div className="min-w-0">
              <div className="text-xs font-semibold text-[#C5A46D]">{t.title}</div>
              {t.description && (
                <div className="text-[11px] text-[#F8F7F4]/80 mt-0.5 leading-snug">{t.description}</div>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              aria-label="Dismiss notification"
              className="text-[#F8F7F4]/60 hover:text-white shrink-0 transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};

const AppShell: React.FC = () => {
  const { view } = useReWear();

  React.useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [view]);

  const renderActiveView = () => {
    switch (view) {
      case 'landing':
        return <LandingPage />;
      case 'dashboard':
        return <DashboardView />;
      case 'wardrobe':
        return <WardrobeStudio />;
      case 'style-lab':
        return <AIStyleLab />;
      case 'assistant':
        return <ReWearAssistant />;
      case 'gap-finder':
        return <GapFinderView />;
      case 'thrift':
        return <ThriftHubView key="thrift" initialTab="thrift" />;
      case 'nearby-shops':
        return <ThriftHubView key="shops" initialTab="shops" />;
      case 'rent':
        return <RentalMarketplaceView />;
      case 'sell':
        return <SellAndEarningsView />;
      case 'style-dna':
        return <StyleDNAAndTryOnView key="style-dna" initialTab="dna" />;
      case 'try-on':
        return <StyleDNAAndTryOnView key="try-on" initialTab="try-on" />;
      case 'planner':
        return <PlannerAndSocialView key="planner" initialTab="planner" />;
      case 'social':
        return <PlannerAndSocialView key="social" initialTab="social" />;
      case 'sustainability':
        return <SustainabilityAndPortalsView key="sustainability" initialTab="sustainability" />;
      case 'portals':
        return <SustainabilityAndPortalsView key="portals" initialTab="portals" />;
      default:
        return <LandingPage />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F7F4] dark:bg-[#121212] transition-colors">
      <Navbar />
      <main className="flex-1">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={view}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: EDITORIAL_EASE }}
          >
            {renderActiveView()}
          </motion.div>
        </AnimatePresence>
      </main>
      <CartCheckoutDrawer />
      <OnboardingModal />
      <AuthModal />
      <InvestorDemoGuide />
      <OfflineIndicator />
      <ToastStack />
    </div>
  );
};

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error?.message || 'Unexpected rendering error' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F8F7F4] text-[#111111] flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-2xl bg-white border border-[#111111]/10 p-6 space-y-4 shadow-sm">
            <h1 className="text-xl font-editorial font-medium">ReWear AI Studio Recovery</h1>
            <p className="text-sm text-[#5F5F5F]">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2.5 rounded-lg bg-[#176B4D] text-white text-sm font-semibold"
            >
              Reload ReWear AI
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AppErrorBoundary>
        <AuthProvider>
          <ReWearProvider>
            <AppShell />
          </ReWearProvider>
        </AuthProvider>
      </AppErrorBoundary>
    </MotionConfig>
  );
}
