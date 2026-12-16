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
        <DrawerHeader className="border-b border-white/10 pb-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BookMarked className="h-4 w-4 text-[var(--accent-cyan)]" strokeWidth={2} />
              <DrawerTitle className="text-[#F8FAFC]">Справочник-глоссарий</DrawerTitle>
            </div>
            <DrawerClose asChild>
              <Button variant="ghost" size="icon" aria-label="Закрыть глоссарий" className="h-9 w-9 rounded-full">
                <X className="h-4 w-4" strokeWidth={2} />
              </Button>
            </DrawerClose>
          </div>
          <DrawerDescription className="text-xs text-[#C8D1DF]">
            Базовые величины, единицы и законы светотехники ({GLOSSARY_TERMS.length} терминов)
          </DrawerDescription>

          <div className="relative mt-2.5">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#C8D1DF]"
              strokeWidth={1.85}
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Поиск: лм, КСС, троланд, CRI, UGR..."
              aria-label="Поиск по глоссарию"
              className="min-h-11 w-full rounded-[10px] border border-white/15 bg-[#0B0D11] pr-3 pl-10 text-sm text-[#F8FAFC] placeholder:text-[#93A1B8] focus:border-[var(--accent-cyan)] focus:outline-none"
            />
          </div>

          <div className="mt-2.5 flex gap-1.5 overflow-x-auto pb-1">
            {CATEGORIES.map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={cn(
                    'shrink-0 rounded-full border px-3 py-1 font-mono text-[11px] cursor-pointer',
                    active
                      ? 'border-transparent bg-[var(--accent-primary)] font-semibold text-[#0B0D11]'
                      : 'border-white/12 bg-[#0B0D11] text-[#C8D1DF] hover:text-[#F8FAFC]',
                  )}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </DrawerHeader>

        <div className="flex-1 space-y-3 overflow-y-auto px-4 py-3.5">
          {filtered.length === 0 ? (
            <p className="py-8 text-center text-sm text-[#C8D1DF]">
              По запросу «{query}» терминов не найдено.
            </p>
          ) : (
            filtered.map((item) => (
              <article
                key={item.id}
                className="editorial-card rounded-[14px] p-3.5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h3 className="text-sm font-semibold text-[#F8FAFC]">{item.term}</h3>
                  <Badge variant="neutral">{item.category}</Badge>
                </div>

                {(item.symbol || item.unit) && (
                  <div className="mt-2 flex flex-wrap gap-1.5 font-mono text-xs tabular-nums">
                    {item.symbol && (
                      <span className="rounded-[7px] border border-[var(--accent-primary)]/35 bg-[var(--accent-soft)] px-2 py-0.5 font-semibold text-[var(--accent-primary)]">
                        {item.symbol}
                      </span>
                    )}
                    {item.unit && (
                      <span className="rounded-[7px] border border-white/12 bg-[#0B0D11] px-2 py-0.5 text-[var(--accent-cyan)]">
                        {item.unit}
                      </span>
                    )}
                  </div>
                )}

                {item.formula && (
                  <div className="formula-pill mt-2.5 rounded-[8px] px-3 py-2 text-xs text-[#F8FAFC]">
                    {item.formula}
                  </div>
                )}

                <p className="mt-2.5 text-xs leading-relaxed text-[#C8D1DF]">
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
