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
        <DrawerHeader className="border-b border-white/[0.08] pb-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BookMarked className="h-4 w-4 text-[#7DD3FC]" strokeWidth={1.75} />
              <DrawerTitle className="text-[#F5F7FA]">Справочник-глоссарий</DrawerTitle>
            </div>
            <DrawerClose asChild>
              <Button variant="ghost" size="icon" aria-label="Закрыть глоссарий" className="h-9 w-9 rounded-[10px]">
                <X className="h-4 w-4" strokeWidth={1.75} />
              </Button>
            </DrawerClose>
          </div>
          <DrawerDescription className="text-xs text-[#B8C1CC]">
            Базовые величины, единицы и законы светотехники ({GLOSSARY_TERMS.length} терминов)
          </DrawerDescription>

          <div className="relative mt-2.5">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#B8C1CC]"
              strokeWidth={1.75}
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Поиск: лм, КСС, троланд, CRI, UGR..."
              aria-label="Поиск по глоссарию"
              className="min-h-11 w-full rounded-[10px] border border-white/[0.14] bg-[#0E1012] pr-3 pl-10 text-sm text-[#F5F7FA] placeholder:text-[#8490A0] focus:border-[#7DD3FC] focus:outline-none"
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
                    'shrink-0 rounded-[8px] border px-3 py-1 font-mono text-[11px] cursor-pointer',
                    active
                      ? 'border-transparent border-b-2 border-b-[#A86A14] bg-[#FFB347] font-semibold text-[#0E1012]'
                      : 'border-white/[0.10] bg-[#0E1012] text-[#B8C1CC] hover:text-[#F5F7FA]',
                  )}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </DrawerHeader>

        {/* Hairline-divided glossary list (zero nested cards inside DrawerContent) */}
        <div className="flex-1 divide-y divide-white/[0.08] overflow-y-auto px-4 py-2 text-left">
          {filtered.length === 0 ? (
            <p className="py-6 text-sm text-[#B8C1CC]">
              По запросу «{query}» терминов не найдено.
            </p>
          ) : (
            filtered.map((item) => (
              <article key={item.id} className="py-3.5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h3 className="text-sm font-semibold text-[#F5F7FA]">{item.term}</h3>
                  <Badge variant="neutral">{item.category}</Badge>
                </div>

                {(item.symbol || item.unit) && (
                  <div className="mt-2 flex flex-wrap gap-1.5 font-mono text-xs tabular-nums">
                    {item.symbol && (
                      <span className="rounded-[6px] border border-[#FFB347]/35 bg-[#FFB347]/12 px-2 py-0.5 font-semibold text-[#FFB347]">
                        {item.symbol}
                      </span>
                    )}
                    {item.unit && (
                      <span className="rounded-[6px] border border-white/[0.10] bg-[#0E1012] px-2 py-0.5 text-[#7DD3FC]">
                        {item.unit}
                      </span>
                    )}
                  </div>
                )}

                {item.formula && (
                  <div className="mt-2 font-mono text-xs text-[#F5F7FA] tabular-nums">
                    {item.formula}
                  </div>
                )}

                <p className="mt-2 text-xs leading-relaxed text-[#B8C1CC]">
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
