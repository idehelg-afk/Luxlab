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
    <div className="space-y-3">
      {/* Iconic Reigns Portrait Card Stack (exact 260:280 card proportion) */}
      <div className="relative mx-auto h-[244px] w-[226px] sm:h-[292px] sm:w-[271px] select-none">
        {thirdCard && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-4 top-3 bottom-0 opacity-65 scale-[0.94]"
          >
            <ReignsCardBack />
          </div>
        )}
        {nextCard && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-2 top-1.5 bottom-0 opacity-90 scale-[0.97]"
          >
            <ReignsCardBack />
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

      {/* High-contrast Reigns choice buttons */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => commitChoice('left')}
          onMouseEnter={() => handleHoverPreview('left')}
          onMouseLeave={() => handleHoverPreview(null)}
          onFocus={() => handleHoverPreview('left')}
          onBlur={() => handleHoverPreview(null)}
          className="flex min-h-[50px] items-center justify-start gap-2 rounded-[12px] border border-[#24190C]/35 bg-[#382815] px-3 py-2 text-left text-[#F8FAFC] shadow-sm hover:bg-[#4A351D] active:scale-[0.98] cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4 shrink-0 text-[#F5A623]" strokeWidth={2.2} />
          <span className="text-xs font-semibold leading-tight text-[#F8FAFC]">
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
          className="flex min-h-[50px] items-center justify-end gap-2 rounded-[12px] border border-[#24190C]/35 bg-[#382815] px-3 py-2 text-right text-[#F8FAFC] shadow-sm hover:bg-[#4A351D] active:scale-[0.98] cursor-pointer"
        >
          <span className="text-xs font-semibold leading-tight text-[#F8FAFC]">
            {card.right.label}
          </span>
          <ArrowRight className="h-4 w-4 shrink-0 text-[#F5A623]" strokeWidth={2.2} />
        </button>
      </div>
    </div>
  );
}

const CARD_VARIANTS = {
  initial: { scale: 0.94, opacity: 0, y: 12 },
  animate: { scale: 1, opacity: 1, y: 0 },
  exit: (dir: 'left' | 'right' | null) => ({
    x: dir === 'left' ? -340 : 340,
    rotate: dir === 'left' ? -18 : 18,
    opacity: 0,
    transition: { duration: 0.22 },
  }),
};

function DraggableReignsCard({
  card,
  scenarioId,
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
  const rotate = useTransform(x, [-200, 0, 200], [-14, 0, 14]);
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
      className="absolute inset-0 cursor-grab overflow-hidden rounded-[18px] border-[3px] border-[#382815] bg-[#1C1510] shadow-[0_14px_30px_rgba(28,25,23,0.45)] active:cursor-grabbing touch-pan-y"
    >
      {/* Colorful Reigns geometric character portrait */}
      <ReignsCharacterPortrait role={card.role} scenarioId={scenarioId} className="h-full w-full" />

      {/* Top speech overlay bar triggered by drag left */}
      <motion.div
        style={{ opacity: hoveredDir === 'left' ? 1 : leftBannerOpacity }}
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-20 bg-[#1C1612]/92 px-4 py-3 text-left shadow-md"
      >
        <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#F5A623]">
          &lt;- ВЛЕВО
        </div>
        <div className="mt-0.5 text-sm font-semibold leading-snug text-[#F8FAFC]">
          {card.left.label}
        </div>
      </motion.div>

      {/* Top speech overlay bar triggered by drag right */}
      <motion.div
        style={{ opacity: hoveredDir === 'right' ? 1 : rightBannerOpacity }}
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-20 bg-[#1C1612]/92 px-4 py-3 text-right shadow-md"
      >
        <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#F5A623]">
          ВПРАВО -&gt;
        </div>
        <div className="mt-0.5 text-sm font-semibold leading-snug text-[#F8FAFC]">
          {card.right.label}
        </div>
      </motion.div>

      {/* Subtle inner card frame rim */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-2 rounded-[12px] border border-white/25"
      />
    </motion.article>
  );
}
