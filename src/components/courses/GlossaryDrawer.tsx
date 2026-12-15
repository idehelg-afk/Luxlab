import { useMemo, useState } from 'react';
import { BookMarked, Search, X } from 'lucide-react';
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

export function GlossaryDrawer({ open, onOpenChange }: GlossaryDrawerProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'Все' | GlossaryTerm['category']>('Все');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return GLOSSARY_TERMS.filter((item) => {
      if (category !== 'Все' && item.category !== category) return false;
      if (!q) return true;
      return (
        item.term.toLowerCase().includes(q) ||
        item.definition.toLowerCase().includes(q) ||
        (item.symbol?.toLowerCase().includes(q) ?? false) ||
        (item.unit?.toLowerCase().includes(q) ?? false) ||
        (item.formula?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [query, category]);

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="max-h-[85dvh]">
        <DrawerHeader className="border-b border-[var(--border-hairline)] pb-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BookMarked className="h-4 w-4 text-[var(--accent-primary)]" strokeWidth={1.75} />
              <DrawerTitle>Справочник-глоссарий</DrawerTitle>
            </div>
            <DrawerClose asChild>
              <Button variant="ghost" size="icon" aria-label="Закрыть глоссарий" className="h-9 w-9">
                <X className="h-4 w-4" strokeWidth={1.75} />
              </Button>
            </DrawerClose>
          </div>
          <DrawerDescription className="text-xs">
            Базовые величины, единицы и законы светотехники ({GLOSSARY_TERMS.length} терминов)
          </DrawerDescription>

          <div className="relative mt-2">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
              strokeWidth={1.75}
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Поиск: лм, КСС, троланд, CRI, UGR..."
              aria-label="Поиск по глоссарию"
              className="min-h-11 w-full rounded-[8px] border border-[var(--border-hairline)] bg-[var(--surface-chassis)] pr-3 pl-9 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
            />
          </div>

          <div className="mt-2 flex gap-1.5 overflow-x-auto pb-1">
            {CATEGORIES.map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={cn(
                    'shrink-0 rounded-full border px-2.5 py-1 font-mono text-[11px] cursor-pointer',
                    active
                      ? 'border-transparent bg-[var(--accent-primary)] font-semibold text-[var(--accent-ink)]'
                      : 'border-[var(--border-hairline)] bg-[var(--surface-chassis)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
                  )}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </DrawerHeader>

        <div className="flex-1 space-y-2.5 overflow-y-auto px-4 py-3">
          {filtered.length === 0 ? (
            <p className="py-8 text-center text-sm text-[var(--text-muted)]">
              По запросу «{query}» терминов не найдено.
            </p>
          ) : (
            filtered.map((item) => (
              <article
                key={item.id}
                className="instrument-card rounded-[12px] p-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h3 className="text-sm font-semibold text-[var(--text-primary)]">{item.term}</h3>
                  <Badge variant="neutral">{item.category}</Badge>
                </div>

                {(item.symbol || item.unit) && (
                  <div className="mt-1.5 flex flex-wrap gap-1.5 font-mono text-[11px] tabular-nums">
                    {item.symbol && (
                      <span className="rounded-[6px] border border-[var(--border-hairline)] bg-[var(--surface-panel)] px-2 py-0.5 text-[var(--accent-primary)]">
                        {item.symbol}
                      </span>
                    )}
                    {item.unit && (
                      <span className="rounded-[6px] border border-[var(--border-hairline)] bg-[var(--surface-panel)] px-2 py-0.5 text-[var(--text-secondary)]">
                        {item.unit}
                      </span>
                    )}
                  </div>
                )}

                {item.formula && (
                  <div className="formula-pill mt-2 rounded-[8px] px-2.5 py-1.5 text-xs text-[var(--text-primary)]">
                    {item.formula}
                  </div>
                )}

                <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {item.definition}
                </p>
              </article>
            ))
          )}
        </div>
      </DrawerContent>
    </Drawer>
  );
}
