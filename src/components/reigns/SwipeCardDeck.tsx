import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { AnimatePresence, motion, type PanInfo, useMotionValue, useTransform } from 'motion/react';
import { ReignsCardBack, ReignsCharacterPortrait } from '@/components/reigns/ReignsArtwork';
import type { ReignsCard } from '@/types/luxlab';

export interface SwipeCardDeckProps {
  card: ReignsCard;
  scenarioId?: string;
  nextCard?: ReignsCard;
  thirdCard?: ReignsCard;
  cardNumber: number;
  totalCards: number;
  onChoose: (direction: 'left' | 'right') => void;
  onPreviewDirection: (direction: 'left' | 'right' | null) => void;
}

const DRAG_THRESHOLD_PX = 85;
const VELOCITY_THRESHOLD = 420;

export function SwipeCardDeck({
  card,
  scenarioId,
  nextCard,
  thirdCard,
  cardNumber,
  totalCards,
  onChoose,
  onPreviewDirection,
}: SwipeCardDeckProps) {
  const [exitDirection, setExitDirection] = useState<'left' | 'right' | null>(null);
  const [hoveredDir, setHoveredDir] = useState<'left' | 'right' | null>(null);
  const committedCardIdRef = useRef<string | null>(null);

  useEffect(() => {
    committedCardIdRef.current = null;
  }, [card.id]);

  const commitChoice = useCallback(
    (dir: 'left' | 'right') => {
      if (committedCardIdRef.current === card.id) {
        return;
      }
      committedCardIdRef.current = card.id;
      setExitDirection(dir);
      setHoveredDir(null);
      onPreviewDirection(null);
      onChoose(dir);
    },
    [card.id, onChoose, onPreviewDirection],
  );

  // Desktop ArrowLeft / ArrowRight controls with double-commit and input/dialog guards
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;

      const activeEl = document.activeElement as HTMLElement | null;
      if (activeEl) {
        const tag = activeEl.tagName;
        if (
          tag === 'INPUT' ||
          tag === 'TEXTAREA' ||
          tag === 'SELECT' ||
          activeEl.getAttribute('contenteditable') === 'true' ||
          activeEl.isContentEditable
        ) {
          return;
        }
      }

      if (document.querySelector('[role="dialog"]')) {
        return;
      }

      e.preventDefault();
      commitChoice(e.key === 'ArrowLeft' ? 'left' : 'right');
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [commitChoice]);

  const handleHoverPreview = (dir: 'left' | 'right' | null) => {
    setHoveredDir(dir);
    onPreviewDirection(dir);
  };

  return (
    <div className="space-y-4">
      {/* 3D Stacked Portrait Card Deck */}
      <div className="relative mx-auto h-[242px] w-[226px] sm:h-[300px] sm:w-[278px] lg:h-[348px] lg:w-[322px] select-none">
        {thirdCard && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-5 top-4 bottom-0 opacity-65 scale-[0.92] -rotate-2"
          >
            <ReignsCardBack className="border-[#E4E2DC]" />
          </div>
        )}
        {nextCard && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-2.5 top-2 bottom-0 opacity-90 scale-[0.96] rotate-1"
          >
            <ReignsCardBack className="border-[#D8D4C9]" />
          </div>
        )}

        <AnimatePresence mode="popLayout" custom={exitDirection}>
          <DraggableReignsCard
            key={card.id}
            card={card}
            scenarioId={scenarioId}
            cardNumber={cardNumber}
            totalCards={totalCards}
            hoveredDir={hoveredDir}
            customDirection={exitDirection}
            onCommit={commitChoice}
            onPreviewDirection={onPreviewDirection}
          />
        </AnimatePresence>
      </div>

      {/* High-contrast Light Studio tactile choice buttons */}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => commitChoice('left')}
          onMouseEnter={() => handleHoverPreview('left')}
          onMouseLeave={() => handleHoverPreview(null)}
          onFocus={() => handleHoverPreview('left')}
          onBlur={() => handleHoverPreview(null)}
          className="group flex min-h-[58px] items-center justify-start gap-2.5 rounded-[14px] border border-[#E4E2DC] border-b-[3px] border-b-[#D5D1C8] bg-white px-3.5 py-2.5 text-left text-[#111317] hover:border-[#F59E0B] hover:bg-[#FFFBF2] active:translate-y-[1px] active:border-b-2 cursor-pointer"
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] border border-[#F59E0B]/35 bg-[#F59E0B]/12 text-[#B45309] group-hover:bg-[#F59E0B] group-hover:text-[#111317]">
            <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
          </span>
          <span className="text-xs sm:text-[13px] font-semibold leading-snug text-[#111317]">
            {card.left.label}
          </span>
        </button>

        <button
          type="button"
          onClick={() => commitChoice('right')}
          onMouseEnter={() => handleHoverPreview('right')}
          onMouseLeave={() => handleHoverPreview(null)}
          onFocus={() => handleHoverPreview('right')}
          onBlur={() => handleHoverPreview(null)}
          className="group flex min-h-[58px] items-center justify-end gap-2.5 rounded-[14px] border border-[#E4E2DC] border-b-[3px] border-b-[#D5D1C8] bg-white px-3.5 py-2.5 text-right text-[#111317] hover:border-[#0284C7] hover:bg-[#F4FAFE] active:translate-y-[1px] active:border-b-2 cursor-pointer"
        >
          <span className="text-xs sm:text-[13px] font-semibold leading-snug text-[#111317]">
            {card.right.label}
          </span>
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] border border-[#0284C7]/30 bg-[#0284C7]/10 text-[#0284C7] group-hover:bg-[#0284C7] group-hover:text-white">
            <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
          </span>
        </button>
      </div>
    </div>
  );
}

const CARD_VARIANTS = {
  initial: { scale: 0.94, opacity: 0, y: 14 },
  animate: { scale: 1, opacity: 1, y: 0 },
  exit: (dir: 'left' | 'right' | null) => ({
    x: dir === 'left' ? -360 : 360,
    rotate: dir === 'left' ? -18 : 18,
    opacity: 0,
    transition: { duration: 0.22 },
  }),
};

function DraggableReignsCard({
  card,
  scenarioId,
  cardNumber,
  totalCards,
  hoveredDir,
  customDirection,
  onCommit,
  onPreviewDirection,
}: {
  card: ReignsCard;
  scenarioId?: string;
  cardNumber: number;
  totalCards: number;
  hoveredDir: 'left' | 'right' | null;
  customDirection: 'left' | 'right' | null;
  onCommit: (dir: 'left' | 'right') => void;
  onPreviewDirection: (dir: 'left' | 'right' | null) => void;
}) {
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-220, 0, 220], [-14, 0, 14]);
  const leftBannerOpacity = useTransform(x, [-100, -18], [1, 0]);
  const rightBannerOpacity = useTransform(x, [18, 100], [0, 1]);

  const handleDrag = () => {
    const currentX = x.get();
    if (currentX <= -18) {
      onPreviewDirection('left');
    } else if (currentX >= 18) {
      onPreviewDirection('right');
    } else {
      onPreviewDirection(null);
    }
  };

  const handleDragEnd = (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.x < -DRAG_THRESHOLD_PX || info.velocity.x < -VELOCITY_THRESHOLD) {
      onCommit('left');
      return;
    }
    if (info.offset.x > DRAG_THRESHOLD_PX || info.velocity.x > VELOCITY_THRESHOLD) {
      onCommit('right');
      return;
    }
    onPreviewDirection(null);
  };

  return (
    <motion.article
      style={{ x, rotate }}
      drag="x"
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.85}
      onDrag={handleDrag}
      onDragEnd={handleDragEnd}
      custom={customDirection}
      variants={CARD_VARIANTS}
      initial="initial"
      animate="animate"
      exit="exit"
      transition={{ type: 'spring', stiffness: 390, damping: 28 }}
      className="absolute inset-0 cursor-grab overflow-hidden rounded-[22px] border-2 border-[#E4E2DC] bg-white shadow-[0_14px_34px_-14px_rgba(17,19,23,0.22)] active:cursor-grabbing touch-pan-y"
    >
      {/* Crisp Character Portrait Artwork */}
      <ReignsCharacterPortrait role={card.role} scenarioId={scenarioId} className="h-full w-full" />

      {/* Decision Stamp Overlay — Drag Left */}
      <motion.div
        style={{ opacity: hoveredDir === 'left' ? 1 : leftBannerOpacity }}
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-20 border-b-2 border-[#F59E0B] bg-white/95 px-4 py-3 text-left backdrop-blur-sm"
      >
        <div className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-[#B45309]">
          &lt;- РЕШЕНИЕ ВЛЕВО
        </div>
        <div className="mt-0.5 text-sm font-semibold leading-snug text-[#111317]">
          {card.left.label}
        </div>
      </motion.div>

      {/* Decision Stamp Overlay — Drag Right */}
      <motion.div
        style={{ opacity: hoveredDir === 'right' ? 1 : rightBannerOpacity }}
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-20 border-b-2 border-[#0284C7] bg-white/95 px-4 py-3 text-right backdrop-blur-sm"
      >
        <div className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-[#0284C7]">
          РЕШЕНИЕ ВПРАВО -&gt;
        </div>
        <div className="mt-0.5 text-sm font-semibold leading-snug text-[#111317]">
          {card.right.label}
        </div>
      </motion.div>

      {/* Bottom Card Index Pill */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-3 bottom-3 rounded-[8px] border border-[#E4E2DC] bg-white/92 px-2.5 py-1 font-mono text-[10px] font-semibold text-[#111317] tabular-nums shadow-sm"
      >
        {String(cardNumber).padStart(2, '0')} / {String(totalCards).padStart(2, '0')}
      </div>

      {/* Subtle inner optical frame */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-2 rounded-[16px] border border-white/25"
      />
    </motion.article>
  );
}
