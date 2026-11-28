import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { FashionImage } from './BrandLogo';

export const EDITORIAL_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

interface EditorialRevealProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  y?: number;
}

/**
 * Scroll-triggered editorial section reveal using compositor-only transform & opacity.
 */
export const EditorialReveal: React.FC<EditorialRevealProps> = ({
  children,
  className = '',
  delay = 0,
  y = 18,
}) => (
  <motion.div
    initial={{ opacity: 0, y }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, amount: 0.08 }}
    transition={{ duration: 0.6, delay, ease: EDITORIAL_EASE }}
    className={className}
  >
    {children}
  </motion.div>
);

interface EditorialMarqueeProps {
  items: string[];
  dark?: boolean;
}

/**
 * Quiet Lumière Atelier marquee strip using GPU-accelerated CSS translate3d.
 * Pauses calmly on hover and respects prefers-reduced-motion.
 */
export const EditorialMarquee: React.FC<EditorialMarqueeProps> = ({ items, dark = false }) => {
  const repeated = [...items, ...items];
  return (
    <div
      aria-label="ReWear AI atelier pillars"
      className={`overflow-hidden border-y select-none ${
        dark
          ? 'bg-[#123C32] text-[#F6F3EC]/85 border-[#B6935A]/25'
          : 'bg-[#EFECE4]/80 text-[#191715]/70 border-[#191715]/10'
      }`}
    >
      <div className="editorial-marquee-track flex items-center gap-10 py-3.5 whitespace-nowrap">
        {repeated.map((label, idx) => (
          <span
            key={`${label}-${idx}`}
            className="inline-flex items-center gap-10 text-xs font-editorial italic tracking-[0.06em]"
          >
            <span className="text-[15px]">{label}</span>
            <span
              aria-hidden="true"
              className={dark ? 'text-[#C8A97E]' : 'text-[#B6935A]'}
            >
              ✦
            </span>
          </span>
        ))}
      </div>
    </div>
  );
};

interface StaggerCardProps {
  children: React.ReactNode;
  index?: number;
  className?: string;
}

/**
 * Subtle staggered card entrance capped at fast perceived latency (max 200ms stagger).
 */
export const StaggerCard: React.FC<StaggerCardProps> = ({
  children,
  index = 0,
  className = '',
}) => (
  <motion.div
    initial={{ opacity: 0, y: 14 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{
      duration: 0.38,
      delay: Math.min(index * 0.035, 0.2),
      ease: EDITORIAL_EASE,
    }}
    className={className}
  >
    {children}
  </motion.div>
);

export interface AtelierOrbitPiece {
  id: string;
  name: string;
  subtitle: string;
  collection: string;
  priceTag: string;
  image: string;
}

interface LumiereOrbitRingProps {
  pieces: AtelierOrbitPiece[];
  activeId: string;
  onSelect: (piece: AtelierOrbitPiece) => void;
  onInspectActive: () => void;
}

/**
 * Signature Lumière-inspired circular turning photograph ring suspended around
 * a living emerald-bezeled couture medallion, tailored specifically for ReWear AI.
 */
export const LumiereOrbitRing: React.FC<LumiereOrbitRingProps> = ({
  pieces,
  activeId,
  onSelect,
  onInspectActive,
}) => {
  const activePiece = pieces.find((p) => p.id === activeId) || pieces[0];
  const orbitCount = pieces.length;

  return (
    <div
      className="lumiere-orbit-stage relative mx-auto w-[330px] h-[360px] sm:w-[460px] sm:h-[470px] lg:w-[530px] lg:h-[530px] flex items-center justify-center select-none"
      aria-label="Interactive turning ring of ReWear AI wardrobe and marketplace pieces"
    >
      {/* Delicate hanging antique-gold pendant chain descending seamlessly from top edge */}
      <svg
        viewBox="0 0 120 340"
        fill="none"
        aria-hidden="true"
        className="pointer-events-none absolute -top-36 left-1/2 -translate-x-1/2 w-28 h-[340px] z-0 opacity-85"
      >
        <path
          d="M24 0 C34 115, 48 210, 56 296"
          stroke="#B6935A"
          strokeWidth="1.25"
          strokeDasharray="2 2.5"
        />
        <path
          d="M96 0 C86 115, 72 210, 64 296"
          stroke="#B6935A"
          strokeWidth="1.25"
          strokeDasharray="2 2.5"
        />
        <circle cx="60" cy="300" r="5" stroke="#B6935A" strokeWidth="1.35" fill="#F6F3EC" />
      </svg>

      {/* Quiet concentric atelier guide rings */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-[9%] rounded-full border border-[#B6935A]/22"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-[23%] rounded-full border border-dashed border-[#123C32]/14"
      />

      {/* Turning circular ring of 8 upright garment photographs */}
      <div className="lumiere-orbit-ring absolute inset-0 z-10">
        {pieces.map((piece, idx) => {
          const angle = (idx / orbitCount) * Math.PI * 2 - Math.PI / 2;
          const radiusPct = 41.5;
          const left = 50 + radiusPct * Math.cos(angle);
          const top = 50 + radiusPct * Math.sin(angle);
          const isSelected = piece.id === activePiece?.id;

          return (
            <div
              key={piece.id}
              style={{
                left: `${left.toFixed(3)}%`,
                top: `${top.toFixed(3)}%`,
              }}
              className="absolute -translate-x-1/2 -translate-y-1/2 z-20"
            >
              <button
                type="button"
                onClick={() => onSelect(piece)}
                aria-label={`Inspect ${piece.name} (${piece.collection})`}
                className={`lumiere-orbit-item group relative w-[64px] h-[64px] sm:w-[82px] sm:h-[82px] lg:w-[92px] lg:h-[92px] rounded-[20px] p-1 transition-shadow duration-200 ${
                  isSelected
                    ? 'bg-[#FDFBF7] ring-2 ring-[#123C32] shadow-[0_14px_28px_-10px_rgba(18,60,50,0.4)]'
                    : 'bg-[#FDFBF7]/95 ring-1 ring-[#B6935A]/30 shadow-[0_12px_24px_-14px_rgba(25,23,21,0.28)] hover:ring-[#123C32]'
                }`}
              >
                <div className="w-full h-full rounded-[15px] overflow-hidden bg-[#EFECE4]">
                  <FashionImage
                    src={piece.image}
                    alt={piece.name}
                    className="w-full h-full object-cover group-hover:scale-108 transition-transform duration-300"
                  />
                </div>
              </button>
            </div>
          );
        })}
      </div>

      {/* Central Living Emerald-Bezeled Couture Medallion */}
      {activePiece && (
        <div className="lumiere-pendant-float relative z-30 flex flex-col items-center">
          <button
            type="button"
            onClick={onInspectActive}
            aria-label={`Open ${activePiece.name} in ${activePiece.collection}`}
            className="group relative w-[144px] h-[196px] sm:w-[172px] sm:h-[234px] lg:w-[188px] lg:h-[256px] rounded-[999px] p-[7px] bg-gradient-to-b from-[#DFC597] via-[#B6935A] to-[#8C6E3B] shadow-[0_32px_58px_-22px_rgba(18,60,50,0.52)] transition-transform duration-300 hover:scale-[1.03]"
          >
            {/* Inner deep emerald velvet bezel */}
            <div className="relative w-full h-full rounded-[999px] p-[5px] bg-[#123C32] overflow-hidden">
              <div className="relative w-full h-full rounded-[999px] overflow-hidden bg-[#191715]">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activePiece.id}
                    initial={{ opacity: 0, scale: 1.07 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    transition={{ duration: 0.36, ease: EDITORIAL_EASE }}
                    className="w-full h-full"
                  >
                    <FashionImage
                      src={activePiece.image}
                      alt={activePiece.name}
                      className="w-full h-full object-cover"
                    />
                  </motion.div>
                </AnimatePresence>
                {/* Measured emerald luxury scrim at base of oval */}
                <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#0E2B24]/92 via-[#0E2B24]/55 to-transparent flex flex-col items-center justify-end pb-4 px-3 text-center">
                  <span className="text-[9px] sm:text-[10px] tracking-[0.14em] uppercase text-[#DFC597] font-medium">
                    {activePiece.collection}
                  </span>
                  <span className="font-editorial italic text-[13px] sm:text-base text-[#FDFBF7] leading-tight mt-0.5 line-clamp-1">
                    {activePiece.name}
                  </span>
                  <span className="text-[10px] font-mono text-[#F6F3EC]/85 mt-0.5 tabular-nums">
                    {activePiece.priceTag}
                  </span>
                </div>
              </div>
            </div>
          </button>
        </div>
      )}
    </div>
  );
};
