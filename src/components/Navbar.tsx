import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ChevronDown,
  Compass,
  Home,
  LogIn,
  MapPin,
  Menu,
  Moon,
  Play,
  Shirt,
  ShoppingBag,
  Sparkles,
  Sun,
  User,
  X,
} from 'lucide-react';
import { useReWear } from '../context/ReWearContext';
import { useAuth } from '../context/AuthContext';
import { AppView } from '../types/rewear';
import { BrandLogo } from './BrandLogo';
import { EDITORIAL_EASE } from './MotionPrimitives';
import { PWAInstallButton } from './PWAInstallUI';

const PRIMARY_LINKS: Array<{ label: string; view: AppView }> = [
  { label: 'Home', view: 'dashboard' },
  { label: 'Wardrobe', view: 'wardrobe' },
  { label: 'AI Lab', view: 'style-lab' },
  { label: 'Thrift & Map', view: 'thrift' },
  { label: 'Rent', view: 'rent' },
];

const STUDIO_LINKS: Array<{ label: string; desc: string; view: AppView }> = [
  { label: 'Nearby Map (OpenStreetMap)', desc: 'Live Leaflet map, nearby listings & OSRM routes', view: 'nearby-shops' },
  { label: 'Smart Body Measurements', desc: 'Height, chest, waist, preferred size & size charts', view: 'style-dna' },
  { label: '2D Virtual Try-On Studio', desc: 'MediaPipe Pose Landmarker + HTML5 Canvas', view: 'try-on' },
  { label: 'Local AI Stylist', desc: 'Transformers.js + multilingual fashion advisor', view: 'assistant' },
  { label: 'Sell & Earnings', desc: 'List garments locally in IndexedDB & estimate net', view: 'sell' },
  { label: 'Smart Gap Finder', desc: 'Outfit multipliers from missing staples', view: 'gap-finder' },
  { label: 'Outfit Planner', desc: 'Calendar & travel packing assistant', view: 'planner' },
  { label: 'Social Discovery', desc: 'Curated Bengaluru outfit lookbook', view: 'social' },
  { label: 'Sustainability Studio', desc: 'Circular impact & wardrobe reuse', view: 'sustainability' },
  { label: 'Profile & Local Backup', desc: 'IndexedDB export/import & keyless diagnostics', view: 'portals' },
];

export const Navbar: React.FC = () => {
  const {
    view,
    setView,
    cart,
    setCartOpen,
    setOnboardingOpen,
    startInvestorDemo,
    profile,
    theme,
    toggleTheme,
  } = useReWear();
  const { user, setAuthModalOpen } = useAuth();

  const [scrolled, setScrolled] = useState(false);
  const [studioOpen, setStudioOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const isDarkSurface = theme === 'dark' || view === 'style-lab' || view === 'assistant';
  const cartCount = cart.reduce((acc, item) => acc + item.quantity, 0);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setStudioOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const navigate = (target: AppView) => {
    setView(target);
    setStudioOpen(false);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <>
      <header
        className={`fixed top-0 inset-x-0 z-40 transition-colors duration-200 ${
          isDarkSurface
            ? scrolled
              ? 'bg-[#121212]/94 backdrop-blur-md border-b border-white/10 text-[#F5F5F5]'
              : 'bg-[#121212]/80 backdrop-blur-sm border-b border-white/8 text-[#F5F5F5]'
            : scrolled
              ? 'bg-[#F8F7F4]/94 backdrop-blur-md border-b border-[#111111]/10 text-[#111111]'
              : 'bg-[#F8F7F4]/88 backdrop-blur-md border-b border-[#C5A46D]/22 text-[#111111]'
        }`}
      >
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-10 h-16 flex items-center justify-between gap-4">
          {/* Zone 1 (Left on Desktop): Editorial Navigation Links */}
          <nav
            aria-label="Main navigation"
            className="hidden lg:flex items-center gap-5 text-[13px] font-medium flex-1"
          >
            {PRIMARY_LINKS.map((link) => {
              const active = view === link.view || (link.view === 'thrift' && view === 'nearby-shops');
              return (
                <button
                  key={link.view}
                  type="button"
                  onClick={() => navigate(link.view)}
                  className={`relative py-1 whitespace-nowrap shrink-0 transition-colors ${
                    isDarkSurface
                      ? active
                        ? 'text-[#C5A46D]'
                        : 'text-[#F5F5F5]/75 hover:text-[#F5F5F5]'
                      : active
                        ? 'text-[#176B4D] font-semibold'
                        : 'text-[#111111]/70 hover:text-[#111111]'
                  }`}
                >
                  {link.label}
                  {active && (
                    <motion.span
                      layoutId="nav-active-underline"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className={`absolute left-0 right-0 -bottom-0.5 h-[1.5px] ${
                        isDarkSurface ? 'bg-[#C5A46D]' : 'bg-[#176B4D]'
                      }`}
                    />
                  )}
                </button>
              );
            })}

            {/* Atelier Studio Popover */}
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setStudioOpen((o) => !o)}
                aria-expanded={studioOpen}
                className={`inline-flex items-center gap-1 py-1 whitespace-nowrap shrink-0 transition-colors ${
                  isDarkSurface
                    ? 'text-[#F5F5F5]/75 hover:text-[#F5F5F5]'
                    : 'text-[#111111]/70 hover:text-[#111111]'
                }`}
              >
                Atelier
                <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${studioOpen ? 'rotate-180' : ''}`} />
              </button>

              <AnimatePresence>
                {studioOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.97 }}
                    transition={{ duration: 0.18, ease: EDITORIAL_EASE }}
                    className={`absolute left-0 mt-3 w-[480px] rounded-2xl border p-3.5 shadow-2xl grid grid-cols-2 gap-1 origin-top-left ${
                      isDarkSurface
                        ? 'bg-[#1A1A1A]/96 backdrop-blur-xl border-[#2E2E2E] text-[#F5F5F5]'
                        : 'bg-[#FFFFFF]/98 backdrop-blur-xl border-[#C5A46D]/30 text-[#111111]'
                    }`}
                  >
                    {STUDIO_LINKS.map((item) => (
                      <button
                        key={item.view}
                        type="button"
                        onClick={() => navigate(item.view)}
                        className={`text-left p-2.5 rounded-xl transition-colors ${
                          view === item.view
                            ? isDarkSurface
                              ? 'bg-white/10 text-[#C5A46D]'
                              : 'bg-[#F8F7F4] text-[#176B4D]'
                            : isDarkSurface
                              ? 'hover:bg-white/6'
                              : 'hover:bg-[#F8F7F4]'
                        }`}
                      >
                        <div className="text-[13px] font-semibold leading-snug">{item.label}</div>
                        <div
                          className={`text-[11px] mt-0.5 leading-snug ${
                            isDarkSurface ? 'text-white/55' : 'text-[#5F5F5F]'
                          }`}
                        >
                          {item.desc}
                        </div>
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        setStudioOpen(false);
                        startInvestorDemo();
                      }}
                      className={`col-span-2 mt-1.5 flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                        isDarkSurface
                          ? 'bg-[#C5A46D] text-[#111111] hover:bg-[#b8955d]'
                          : 'bg-[#176B4D] text-[#F8F7F4] hover:bg-[#135A40]'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <Play className="w-3.5 h-3.5 fill-current" />
                        Experience ReWear Atelier — Guided Tour
                      </span>
                      <span>Begin</span>
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </nav>

          {/* Zone 2 (Centered on Desktop): Single-Line Brand Wordmark */}
          <div className="flex items-center lg:justify-center shrink-0">
            <button
              type="button"
              onClick={() => navigate('landing')}
              className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#176B4D] rounded-md px-1"
              aria-label="ReWear AI Home"
            >
              <BrandLogo dark={isDarkSurface} />
            </button>
          </div>

          {/* Zone 3 (Right): Theme Toggle, PWA Install, Bag, Auth / Profile */}
          <div className="flex items-center justify-end gap-2 shrink-0 lg:flex-1">
            <div className="hidden xl:block">
              <PWAInstallButton />
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className={`p-2 rounded-lg transition-colors ${
                isDarkSurface
                  ? 'text-[#C5A46D] hover:bg-white/10'
                  : 'text-[#111111]/75 hover:bg-[#111111]/6'
              }`}
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label={`Open shopping bag (${cartCount} items)`}
              className={`relative inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                isDarkSurface
                  ? 'text-[#F5F5F5]/85 hover:bg-white/10'
                  : 'text-[#111111]/80 hover:bg-[#111111]/6'
              }`}
            >
              <ShoppingBag className="w-4 h-4" />
              <span className="hidden sm:inline">Bag</span>
              <AnimatePresence>
                {cartCount > 0 && (
                  <motion.span
                    key={cartCount}
                    initial={{ scale: 0.55, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.55, opacity: 0 }}
                    transition={{ type: 'spring', stiffness: 480, damping: 24 }}
                    className={`min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold flex items-center justify-center tabular-nums ${
                      isDarkSurface
                        ? 'bg-[#C5A46D] text-[#111111]'
                        : 'bg-[#176B4D] text-[#F8F7F4]'
                    }`}
                  >
                    {cartCount}
                  </motion.span>
                )}
              </AnimatePresence>
            </button>

            {user ? (
              <button
                type="button"
                onClick={() => navigate('portals')}
                aria-label="Open signed-in profile"
                className={`hidden sm:inline-flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full border text-xs font-semibold transition-colors ${
                  isDarkSurface
                    ? 'border-white/15 bg-white/8 text-[#F5F5F5] hover:bg-white/14'
                    : 'border-[#111111]/12 bg-white text-[#111111] hover:border-[#176B4D]/45'
                }`}
              >
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || 'User'}
                    className="w-6 h-6 rounded-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <span className="w-6 h-6 rounded-full bg-[#176B4D] text-white flex items-center justify-center text-[10px] font-bold">
                    {(user.displayName || user.email || 'U')[0].toUpperCase()}
                  </span>
                )}
                <span className="max-w-[90px] truncate">{(user.displayName || 'Account').split(' ')[0]}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className={`hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border text-xs font-semibold whitespace-nowrap transition-colors ${
                  isDarkSurface
                    ? 'border-[#C5A46D]/45 text-[#C5A46D] hover:bg-white/8'
                    : 'border-[#111111]/15 text-[#111111] hover:bg-[#111111]/5'
                }`}
              >
                <LogIn className="w-3.5 h-3.5" />
                Sign In
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                if (view === 'landing' && !profile.onboardingCompleted) {
                  setOnboardingOpen(true);
                } else {
                  navigate('style-lab');
                }
              }}
              className={`hidden md:inline-flex items-center justify-center px-4 py-2 text-xs font-semibold rounded-full whitespace-nowrap shrink-0 transition-colors ${
                isDarkSurface
                  ? 'bg-[#C5A46D] text-[#111111] hover:bg-[#b8955d]'
                  : 'bg-[#176B4D] text-[#F8F7F4] hover:bg-[#135A40]'
              }`}
            >
              {view === 'landing' ? 'Begin Styling' : 'AI Style Lab'}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((o) => !o)}
              aria-label="Toggle navigation menu"
              className={`lg:hidden p-2 rounded-lg ${
                isDarkSurface ? 'text-[#F5F5F5]' : 'text-[#111111]'
              }`}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Full Menu Sheet */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.22, ease: EDITORIAL_EASE }}
            className="fixed inset-0 z-50 lg:hidden bg-[#F8F7F4] dark:bg-[#121212] text-[#111111] dark:text-[#F5F5F5] pt-16 pb-24 px-5 overflow-y-auto"
          >
            <div className="flex items-center justify-between mb-5 pt-2">
              <span className="text-xs tracking-widest uppercase text-[#176B4D] dark:text-[#C5A46D] font-semibold">
                ReWear Atelier
              </span>
              <div className="flex items-center gap-2">
                {!user && (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      setAuthModalOpen(true);
                    }}
                    className="px-3 py-1.5 rounded-full bg-[#176B4D] text-white text-xs font-semibold"
                  >
                    Sign In
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close mobile menu"
                  className="p-2 rounded-lg bg-[#EFECE4] dark:bg-[#1E1E1E]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="mb-4">
              <PWAInstallButton />
            </div>

            <div className="space-y-1">
              {PRIMARY_LINKS.map((l) => (
                <button
                  key={l.view}
                  type="button"
                  onClick={() => navigate(l.view)}
                  className="w-full text-left py-3 text-2xl font-editorial font-medium border-b border-[#111111]/10 dark:border-[#2E2E2E] flex items-center justify-between"
                >
                  <span>{l.label}</span>
                  {view === l.view && (
                    <span className="text-xs font-sans text-[#176B4D] dark:text-[#C5A46D]">Active</span>
                  )}
                </button>
              ))}
            </div>
            <p className="text-xs tracking-widest uppercase text-[#5F5F5F] dark:text-[#A3A3A3] mt-6 mb-3">
              Atelier Suites
            </p>
            <div className="grid grid-cols-1 gap-2">
              {STUDIO_LINKS.map((item) => (
                <button
                  key={item.view}
                  type="button"
                  onClick={() => navigate(item.view)}
                  className="w-full text-left p-3 rounded-xl bg-white dark:bg-[#1A1A1A] border border-[#111111]/8 dark:border-[#2E2E2E]"
                >
                  <div className="text-sm font-semibold">{item.label}</div>
                  <div className="text-xs text-[#5F5F5F] dark:text-[#A3A3A3]">{item.desc}</div>
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Compact 5-Item Mobile Bottom Navigation Bar with Centered Distinctive AI Style Lab Button */}
      <nav
        aria-label="Mobile quick navigation"
        className="fixed bottom-0 inset-x-0 z-30 lg:hidden bg-[#FFFFFF]/96 dark:bg-[#1A1A1A]/96 backdrop-blur-md border-t border-[#111111]/10 dark:border-[#2E2E2E] px-2 h-15 flex items-center justify-around text-[#111111] dark:text-[#F5F5F5]"
      >
        <button
          type="button"
          onClick={() => navigate('dashboard')}
          className={`flex flex-col items-center justify-center gap-0.5 min-w-[54px] min-h-[44px] text-[10px] font-medium transition-colors ${
            view === 'dashboard' || view === 'landing'
              ? 'text-[#176B4D] dark:text-[#C5A46D] font-semibold'
              : 'text-[#5F5F5F] dark:text-[#A3A3A3]'
          }`}
        >
          <Home className="w-[18px] h-[18px]" />
          <span>Home</span>
        </button>

        <button
          type="button"
          onClick={() => navigate('nearby-shops')}
          className={`flex flex-col items-center justify-center gap-0.5 min-w-[54px] min-h-[44px] text-[10px] font-medium transition-colors ${
            view === 'nearby-shops' || view === 'thrift' || view === 'rent'
              ? 'text-[#176B4D] dark:text-[#C5A46D] font-semibold'
              : 'text-[#5F5F5F] dark:text-[#A3A3A3]'
          }`}
        >
          <Compass className="w-[18px] h-[18px]" />
          <span>Discover</span>
        </button>

        {/* Centered Distinctive Elevated AI Style Lab Action */}
        <button
          type="button"
          onClick={() => navigate('style-lab')}
          aria-label="AI Style Lab"
          className={`-mt-4 flex flex-col items-center justify-center w-14 h-14 rounded-2xl shadow-lg border transition-transform active:scale-95 ${
            view === 'style-lab'
              ? 'bg-[#C5A46D] text-[#111111] border-[#111111]/15'
              : 'bg-[#176B4D] text-[#F8F7F4] border-[#C5A46D]/45'
          }`}
        >
          <Sparkles className="w-5 h-5" />
          <span className="text-[9px] font-bold tracking-tight mt-0.5">AI Lab</span>
        </button>

        <button
          type="button"
          onClick={() => navigate('wardrobe')}
          className={`flex flex-col items-center justify-center gap-0.5 min-w-[54px] min-h-[44px] text-[10px] font-medium transition-colors ${
            view === 'wardrobe'
              ? 'text-[#176B4D] dark:text-[#C5A46D] font-semibold'
              : 'text-[#5F5F5F] dark:text-[#A3A3A3]'
          }`}
        >
          <Shirt className="w-[18px] h-[18px]" />
          <span>Wardrobe</span>
        </button>

        <button
          type="button"
          onClick={() => navigate('portals')}
          className={`flex flex-col items-center justify-center gap-0.5 min-w-[54px] min-h-[44px] text-[10px] font-medium transition-colors ${
            view === 'portals' || view === 'style-dna'
              ? 'text-[#176B4D] dark:text-[#C5A46D] font-semibold'
              : 'text-[#5F5F5F] dark:text-[#A3A3A3]'
          }`}
        >
          <User className="w-[18px] h-[18px]" />
          <span>Profile</span>
        </button>
      </nav>
    </>
  );
};

export { MapPin };
