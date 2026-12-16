import { Fragment, useMemo, useState } from 'react';
import { BookMarked, ChevronDown, Search, X } from 'lucide-react';
import { motion } from 'motion/react';
import { GLOSSARY_TERMS } from '@/data/glossary';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from '@/components/ui/drawer';
import { cn } from '@/lib/utils';
import type { GlossaryTerm } from '@/types/luxlab';

const CATEGORIES: Array<'Все' | GlossaryTerm['category']> = [
  'Все',
  'Фотометрия',
  'Оптика',
  'Колориметрия',
  'Зрение и СОИ',
  'Приёмники',
];

export interface GlossaryDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * Renders lightweight lighting-engineering math notation (`_{sub}` and `^{sup}`)
 * into semantic HTML `<sub>` and `<sup>` elements without external math libraries.
 */
export function MathText({ text }: { text: string }) {
  const tokens = text.split(/(_\{[^}]+\}|\^\{[^}]+\})/g);
  return (
    <>
      {tokens.map((token, idx) => {
        if (token.startsWith('_{') && token.endsWith('}')) {
          return (
            <sub key={idx} className="text-[0.75em] leading-none align-[-0.2em]">
              {token.slice(2, -1)}
            </sub>
          );
        }
        if (token.startsWith('^{') && token.endsWith('}')) {
          return (
            <sup key={idx} className="text-[0.75em] leading-none align-[0.35em]">
              {token.slice(2, -1)}
            </sup>
          );
        }
        return <Fragment key={idx}>{token}</Fragment>;
      })}
    </>
  );
}

function stripMathMarkup(text?: string): string {
  return (text ?? '').replace(/[_^]\{([^}]+)\}/g, '$1').toLowerCase();
}

export function GlossaryDrawer({ open, onOpenChange }: GlossaryDrawerProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'Все' | GlossaryTerm['category']>('Все');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return GLOSSARY_TERMS.filter((item) => {
      if (category !== 'Все' && item.category !== category) return false;
      if (!q) return true;
      return (
        stripMathMarkup(item.term).includes(q) ||
        item.definition.toLowerCase().includes(q) ||
        stripMathMarkup(item.symbol).includes(q) ||
        stripMathMarkup(item.unit).includes(q) ||
        stripMathMarkup(item.formula).includes(q)
      );
    });
  }, [query, category]);

  const toggleExpanded = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="max-h-[92dvh] w-full max-w-full overflow-hidden lg:max-w-[1200px] rounded-t-[24px] border-t border-x border-[#111317]/[0.10] bg-[#F7F6F2] text-[#111317]">
        {/* Sticky Light Studio Header */}
        <DrawerHeader className="sticky top-0 z-10 flex w-full min-w-0 flex-col border-b border-[#111317]/[0.08] bg-white px-4 pt-3 pb-4 sm:px-7">
          <div className="flex w-full min-w-0 items-start justify-between gap-3">
            <div className="flex min-w-0 flex-1 items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px] bg-[#0284C7]/10 text-[#0284C7]">
                <BookMarked className="h-4 w-4" strokeWidth={1.75} />
              </span>
              <div className="min-w-0 flex-1">
                <DrawerTitle className="font-display text-base sm:text-lg font-bold text-[#111317]">
                  Справочник-глоссарий
                </DrawerTitle>
                <DrawerDescription className="text-xs text-[#5A6270] leading-snug">
                  Базовые величины, единицы СИ и законы светотехники ({filtered.length} из{' '}
                  {GLOSSARY_TERMS.length})
                </DrawerDescription>
              </div>
            </div>

            <DrawerClose asChild>
              <Button
                variant="outline"
                size="icon"
                aria-label="Закрыть глоссарий"
                className="h-9 w-9 shrink-0 rounded-[10px]"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </Button>
            </DrawerClose>
          </div>

          <div className="mt-3.5 flex w-full min-w-0 flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative w-full min-w-0 flex-1 lg:max-w-md">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8B93A1]"
                strokeWidth={1.75}
              />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Поиск: лм, КСС, троланд, CRI, UGR..."
                aria-label="Поиск по глоссарию"
                className="min-h-11 w-full rounded-[12px] border border-[#111317]/[0.12] bg-[#F7F6F2] pr-9 pl-10 text-sm text-[#111317] placeholder:text-[#8B93A1] focus:border-[#0284C7] focus:bg-white focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  aria-label="Очистить поиск"
                  onClick={() => setQuery('')}
                  className="absolute top-1/2 right-2.5 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-[#8B93A1] hover:bg-[#111317]/[0.06] hover:text-[#111317] cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" strokeWidth={1.75} />
                </button>
              )}
            </div>

            {/* Category filter pills with spring layoutId */}
            <div className="flex w-full min-w-0 flex-wrap gap-1.5 lg:w-auto">
              {CATEGORIES.map((cat) => {
                const active = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={cn(
                      'relative shrink-0 rounded-[10px] px-3 py-2 font-mono text-[11px] font-medium cursor-pointer transition-colors',
                      active
                        ? 'text-[#111317] font-semibold'
                        : 'text-[#5A6270] hover:text-[#111317]',
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="glossary-cat-pill"
                        transition={{ type: 'spring', stiffness: 440, damping: 32 }}
                        className="absolute inset-0 rounded-[10px] border border-[#B45309]/25 bg-[#F59E0B] -z-0"
                      />
                    )}
                    <span className="relative z-10">{cat}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </DrawerHeader>

        {/* Scrollable Body: Desktop 2–3 col grid, Mobile accordion list */}
        <div
          data-lenis-prevent=""
          data-vaul-no-drag=""
          className="flex-1 overflow-y-auto px-5 py-5 sm:px-7 text-left"
        >
          {filtered.length === 0 ? (
            <div className="studio-card rounded-[16px] p-8 text-center">
              <p className="text-sm font-medium text-[#5A6270]">
                По запросу «{query}» терминов не найдено.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3 lg:gap-4">
              {filtered.map((item) => {
                const expanded = Boolean(expandedIds[item.id]);
                return (
                  <article
                    key={item.id}
                    className={cn(
                      'studio-card-interactive flex flex-col justify-between rounded-[16px] bg-white p-4 transition-colors',
                      expanded && 'border-[#0284C7]/35',
                    )}
                  >
                    <button
                      type="button"
                      aria-expanded={expanded}
                      onClick={() => toggleExpanded(item.id)}
                      className="flex w-full items-start justify-between gap-2 text-left cursor-pointer"
                    >
                      <div className="min-w-0 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge variant="neutral" className="text-[10px]">
                            {item.category}
                          </Badge>
                          {item.symbol && (
                            <span className="rounded-[6px] border border-[#F59E0B]/35 bg-[#F59E0B]/[0.12] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#B45309] tabular-nums">
                              <MathText text={item.symbol} />
                            </span>
                          )}
                          {item.unit && (
                            <span className="rounded-[6px] border border-[#0284C7]/25 bg-[#0284C7]/[0.08] px-2 py-0.5 font-mono text-[11px] font-medium text-[#0284C7] tabular-nums">
                              <MathText text={item.unit} />
                            </span>
                          )}
                        </div>
                        <h3 className="font-display text-[15px] font-semibold leading-snug text-[#111317]">
                          <MathText text={item.term} />
                        </h3>
                      </div>

                      <ChevronDown
                        className={cn(
                          'mt-1 h-4 w-4 shrink-0 text-[#8B93A1] transition-transform duration-200',
                          expanded && 'rotate-180 text-[#0284C7]',
                        )}
                        strokeWidth={1.75}
                      />
                    </button>

                    {item.formula && (
                      <div
                        data-testid={`glossary-formula-${item.id}`}
                        className="mt-3 overflow-x-auto rounded-[10px] border border-[#0284C7]/20 bg-[#0284C7]/[0.06] px-3 py-2 font-mono text-[12.5px] font-semibold leading-relaxed text-[#0369A1] tabular-nums whitespace-nowrap"
                      >
                        <MathText text={item.formula} />
                      </div>
                    )}

                    {/* Always visible crisp preview on desktop (expands full on click); accordion on mobile */}
                    <div
                      className={cn(
                        'mt-3 border-t border-[#111317]/[0.07] pt-2.5 text-xs leading-relaxed text-[#5A6270]',
                        expanded ? 'block' : 'hidden md:block',
                      )}
                    >
                      <p className={cn(!expanded && 'md:line-clamp-3')}>{item.definition}</p>
                      {expanded && (
                        <div className="mt-2.5 flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase tracking-[0.06em] text-[#8B93A1]">
                          <span>Код: {item.id}</span>
                          {item.symbol && (
                            <span>
                              · Обозначение: <MathText text={item.symbol} />
                            </span>
                          )}
                          {item.unit && (
                            <span>
                              · СИ: <MathText text={item.unit} />
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </DrawerContent>
    </Drawer>
  );
}
