import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, FlaskConical } from 'lucide-react';
import { AnimatePresence, motion, type PanInfo, useMotionValue, useTransform } from 'motion/react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { ReignsCard } from '@/types/luxlab';

export interface SwipeCardDeckProps {
  card: ReignsCard;
  nextCard?: ReignsCard;
  thirdCard?: ReignsCard;
  cardNumber: number;
  totalCards: number;
  onChoose: (direction: 'left' | 'right') => void;
  onPreviewDirection: (direction: 'left' | 'right' | null) => void;
}

const DRAG_THRESHOLD_PX = 95;
const VELOCITY_THRESHOLD = 450;

export function SwipeCardDeck({
  card,
  nextCard,
  thirdCard,
  cardNumber,
  totalCards,
  onChoose,
  onPreviewDirection,
}: SwipeCardDeckProps) {
  const [exitDirection, setExitDirection] = useState<'left' | 'right' | null>(null);
  const committedCardIdRef = useRef<string | null>(null);

  const commitChoice = useCallback(
    (dir: 'left' | 'right') => {
      if (committedCardIdRef.current === card.id) {
        return;
      }
      committedCardIdRef.current = card.id;
      setExitDirection(dir);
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

  return (
    <div className="space-y-3.5">
      <div className="relative h-[350px] sm:h-[370px] w-full select-none">
        {thirdCard && (
          <div
            aria-hidden="true"
            className="tactile-card pointer-events-none absolute inset-x-6 top-5 bottom-0 rounded-[16px] opacity-30 scale-[0.93]"
          />
        )}
        {nextCard && (
          <div
            aria-hidden="true"
            className="tactile-card pointer-events-none absolute inset-x-3 top-2.5 bottom-0 rounded-[16px] opacity-55 scale-[0.965]"
          />
        )}

        <AnimatePresence mode="popLayout" custom={exitDirection}>
          <DraggableReignsCard
            key={card.id}
            card={card}
            cardNumber={cardNumber}
            totalCards={totalCards}
            customDirection={exitDirection}
            onCommit={commitChoice}
            onPreviewDirection={onPreviewDirection}
          />
        </AnimatePresence>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Button
          variant="secondary"
          size="md"
          onClick={() => commitChoice('left')}
          onMouseEnter={() => onPreviewDirection('left')}
          onMouseLeave={() => onPreviewDirection(null)}
          onFocus={() => onPreviewDirection('left')}
          onBlur={() => onPreviewDirection(null)}
          className="h-auto min-h-[52px] justify-start gap-2.5 px-3.5 py-2.5 text-left whitespace-normal"
        >
          <ArrowLeft className="h-4 w-4 shrink-0 text-[var(--accent-primary)]" strokeWidth={2} />
          <div className="min-w-0 flex-1">
            <span className="block text-xs font-semibold leading-tight text-[var(--text-primary)]">
              {card.left.label}
            </span>
            <span className="mt-0.5 hidden md:inline-block font-mono text-[10px] text-[var(--text-muted)]">
              [←] Влево
            </span>
          </div>
        </Button>

        <Button
          variant="secondary"
          size="md"
          onClick={() => commitChoice('right')}
          onMouseEnter={() => onPreviewDirection('right')}
          onMouseLeave={() => onPreviewDirection(null)}
          onFocus={() => onPreviewDirection('right')}
          onBlur={() => onPreviewDirection(null)}
          className="h-auto min-h-[52px] justify-end gap-2.5 px-3.5 py-2.5 text-right whitespace-normal"
        >
          <div className="min-w-0 flex-1">
            <span className="block text-xs font-semibold leading-tight text-[var(--text-primary)]">
              {card.right.label}
            </span>
            <span className="mt-0.5 hidden md:inline-block font-mono text-[10px] text-[var(--text-muted)]">
              Вправо [→]
            </span>
          </div>
          <ArrowRight className="h-4 w-4 shrink-0 text-[var(--accent-primary)]" strokeWidth={2} />
        </Button>
      </div>
    </div>
  );
}

const CARD_VARIANTS = {
  initial: { scale: 0.96, opacity: 0, y: 10 },
  animate: { scale: 1, opacity: 1, y: 0 },
  exit: (dir: 'left' | 'right' | null) => ({
    x: dir === 'left' ? -340 : 340,
    rotate: dir === 'left' ? -14 : 14,
    opacity: 0,
    transition: { duration: 0.2 },
  }),
};

function DraggableReignsCard({
  card,
  cardNumber,
  totalCards,
  customDirection,
  onCommit,
  onPreviewDirection,
}: {
  card: ReignsCard;
  cardNumber: number;
  totalCards: number;
  customDirection: 'left' | 'right' | null;
  onCommit: (dir: 'left' | 'right') => void;
  onPreviewDirection: (dir: 'left' | 'right' | null) => void;
}) {
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-200, 0, 200], [-12, 0, 12]);
  const leftStampOpacity = useTransform(x, [-110, -25], [1, 0]);
  const rightStampOpacity = useTransform(x, [25, 110], [0, 1]);
  const sheenX = useTransform(x, [-180, 0, 180], ['15%', '50%', '85%']);
  const sheenBackground = useTransform(
    sheenX,
    (pos) =>
      `radial-gradient(circle at ${pos} 0%, rgba(245, 166, 35, 0.14), rgba(255, 255, 255, 0.02) 45%, transparent 72%)`,
  );

  const handleDrag = () => {
    const currentX = x.get();
    if (currentX <= -20) {
      onPreviewDirection('left');
    } else if (currentX >= 20) {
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
      transition={{ type: 'spring', stiffness: 390, damping: 29 }}
      className="tactile-card absolute inset-0 flex cursor-grab flex-col justify-between overflow-hidden rounded-[16px] p-5 sm:p-6 active:cursor-grabbing touch-pan-y"
    >
      {/* Dynamic specular light sheen on card tilt */}
      <motion.div
        aria-hidden="true"
        style={{ background: sheenBackground }}
        className="pointer-events-none absolute inset-0"
      />

      {/* Corner registration crosshairs */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-2 left-2.5 font-mono text-[10px] text-[var(--border-reticle)]"
      >
        +
      </span>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-2 right-2.5 font-mono text-[10px] text-[var(--border-reticle)]"
      >
        +
      </span>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-2 left-2.5 font-mono text-[10px] text-[var(--border-reticle)]"
      >
        +
      </span>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-2 right-2.5 font-mono text-[10px] text-[var(--border-reticle)]"
      >
        +
      </span>

      {/* Directional choice stamps */}
      <motion.div
        style={{ opacity: leftStampOpacity }}
        aria-hidden="true"
        className="pointer-events-none absolute top-4 left-4 z-20 max-w-[75%] rounded-[8px] border border-[var(--accent-primary)] bg-[var(--surface-chassis)]/95 px-2.5 py-1.5 font-mono text-xs font-semibold text-[var(--accent-primary)]"
      >
        &lt;- {card.left.label}
      </motion.div>

      <motion.div
        style={{ opacity: rightStampOpacity }}
        aria-hidden="true"
        className="pointer-events-none absolute top-4 right-4 z-20 max-w-[75%] rounded-[8px] border border-[var(--accent-primary)] bg-[var(--surface-chassis)]/95 px-2.5 py-1.5 text-right font-mono text-xs font-semibold text-[var(--accent-primary)]"
      >
        {card.right.label} -&gt;
      </motion.div>

      <div className="relative z-10 space-y-3.5">
        <div className="flex items-center justify-between gap-2 border-b border-[var(--border-hairline)] pb-3">
          <div className="min-w-0">
            <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--accent-primary)]">
              {card.role}
            </div>
            <div className="mt-0.5 font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
              РЕШЕНИЕ {cardNumber} / {totalCards}
            </div>
          </div>
          <Badge variant="neutral">{card.tag}</Badge>
        </div>

        <p className="text-base font-medium leading-[1.52] text-[var(--text-primary)] sm:text-[17px]">
          {card.prompt}
        </p>
      </div>

      <div className="relative z-10 formula-pill flex items-start gap-2.5 rounded-[10px] px-3.5 py-2.5 text-xs text-[var(--text-secondary)]">
        <FlaskConical
          className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-primary)]"
          strokeWidth={1.75}
        />
        <span>{card.formulaHint}</span>
      </div>
    </motion.article>
  );
}
