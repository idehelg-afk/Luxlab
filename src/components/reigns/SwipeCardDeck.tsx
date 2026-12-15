import { useState } from 'react';
import { ArrowLeft, ArrowRight, FlaskConical } from 'lucide-react';
import { AnimatePresence, motion, type PanInfo, useMotionValue, useTransform } from 'motion/react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { ReignsCard } from '@/types/luxlab';

export interface SwipeCardDeckProps {
  card: ReignsCard;
  nextCard?: ReignsCard;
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
  cardNumber,
  totalCards,
  onChoose,
  onPreviewDirection,
}: SwipeCardDeckProps) {
  const [exitDirection, setExitDirection] = useState<'left' | 'right' | null>(null);

  const commitChoice = (dir: 'left' | 'right') => {
    setExitDirection(dir);
    onPreviewDirection(null);
    onChoose(dir);
  };

  return (
    <div className="space-y-3">
      <div className="relative h-[330px] w-full select-none">
        {nextCard && (
          <div
            aria-hidden="true"
            className="instrument-card pointer-events-none absolute inset-x-3 top-3 bottom-0 rounded-[14px] opacity-45 scale-[0.96]"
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

      <div className="grid grid-cols-2 gap-2.5">
        <Button
          variant="secondary"
          size="md"
          onClick={() => commitChoice('left')}
          onMouseEnter={() => onPreviewDirection('left')}
          onMouseLeave={() => onPreviewDirection(null)}
          onFocus={() => onPreviewDirection('left')}
          onBlur={() => onPreviewDirection(null)}
          className="h-auto min-h-[48px] justify-start px-3 py-2 text-left whitespace-normal"
        >
          <ArrowLeft className="h-4 w-4 shrink-0 text-[var(--accent-primary)]" strokeWidth={2} />
          <span className="text-xs leading-tight">{card.left.label}</span>
        </Button>

        <Button
          variant="secondary"
          size="md"
          onClick={() => commitChoice('right')}
          onMouseEnter={() => onPreviewDirection('right')}
          onMouseLeave={() => onPreviewDirection(null)}
          onFocus={() => onPreviewDirection('right')}
          onBlur={() => onPreviewDirection(null)}
          className="h-auto min-h-[48px] justify-end px-3 py-2 text-right whitespace-normal"
        >
          <span className="text-xs leading-tight">{card.right.label}</span>
          <ArrowRight className="h-4 w-4 shrink-0 text-[var(--accent-primary)]" strokeWidth={2} />
        </Button>
      </div>
    </div>
  );
}

const CARD_VARIANTS = {
  initial: { scale: 0.96, opacity: 0, y: 8 },
  animate: { scale: 1, opacity: 1, y: 0 },
  exit: (dir: 'left' | 'right' | null) => ({
    x: dir === 'left' ? -320 : 320,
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
  const rotate = useTransform(x, [-180, 0, 180], [-12, 0, 12]);
  const leftStampOpacity = useTransform(x, [-110, -25], [1, 0]);
  const rightStampOpacity = useTransform(x, [25, 110], [0, 1]);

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
      transition={{ type: 'spring', stiffness: 380, damping: 28 }}
      className="instrument-card absolute inset-0 flex cursor-grab flex-col justify-between overflow-hidden rounded-[14px] p-4 active:cursor-grabbing touch-pan-y"
    >
      {/* Directional choice stamps */}
      <motion.div
        style={{ opacity: leftStampOpacity }}
        aria-hidden="true"
        className="pointer-events-none absolute top-3 left-3 z-20 max-w-[75%] rounded-[8px] border border-[var(--accent-primary)] bg-[var(--surface-chassis)]/95 px-2.5 py-1.5 font-mono text-xs font-semibold text-[var(--accent-primary)]"
      >
        &lt;- {card.left.label}
      </motion.div>

      <motion.div
        style={{ opacity: rightStampOpacity }}
        aria-hidden="true"
        className="pointer-events-none absolute top-3 right-3 z-20 max-w-[75%] rounded-[8px] border border-[var(--accent-primary)] bg-[var(--surface-chassis)]/95 px-2.5 py-1.5 text-right font-mono text-xs font-semibold text-[var(--accent-primary)]"
      >
        {card.right.label} -&gt;
      </motion.div>

      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2 border-b border-[var(--border-hairline)] pb-2.5">
          <div className="min-w-0">
            <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--accent-primary)]">
              {card.role}
            </div>
            <div className="mt-0.5 font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
              КАРТОЧКА {cardNumber} / {totalCards}
            </div>
          </div>
          <Badge variant="neutral">{card.tag}</Badge>
        </div>

        <p className="text-[15px] font-medium leading-[1.48] text-[var(--text-primary)]">
          {card.prompt}
        </p>
      </div>

      <div className="formula-pill flex items-start gap-2 rounded-[8px] px-3 py-2 text-xs text-[var(--text-secondary)]">
        <FlaskConical
          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent-primary)]"
          strokeWidth={1.75}
        />
        <span>{card.formulaHint}</span>
      </div>
    </motion.article>
  );
}
