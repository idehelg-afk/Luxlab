import { useMemo, useState } from 'react';
import { CalendarDays } from 'lucide-react';
import { getHeatmapDays, type HeatmapDay } from '@/lib/storage';
import { cn } from '@/lib/utils';

export interface ActivityHeatmapProps {
  activityByDate: Record<string, number>;
}

const LEVEL_COLORS: Record<HeatmapDay['level'], string> = {
  0: '#EFECE4',
  1: '#FDE68A',
  2: '#FBBF24',
  3: '#F59E0B',
  4: '#B45309',
};

const WEEKDAYS = ['Пн', '', 'Ср', '', 'Пт', '', 'Вс'];

export function ActivityHeatmap({ activityByDate }: ActivityHeatmapProps) {
  const days = useMemo(() => getHeatmapDays(activityByDate, 12), [activityByDate]);
  const [selected, setSelected] = useState<HeatmapDay | null>(null);

  const weeks = useMemo(() => {
    const cols: HeatmapDay[][] = [];
    for (let i = 0; i < days.length; i += 7) {
      cols.push(days.slice(i, i + 7));
    }
    return cols;
  }, [days]);

  const totalActions = useMemo(
    () => days.reduce((sum, d) => sum + d.count, 0),
    [days],
  );

  const activeDaysCount = useMemo(
    () => days.filter((d) => d.count > 0).length,
    [days],
  );

  return (
    <section className="studio-card flex h-full flex-col justify-between rounded-[20px] p-5 sm:p-6 space-y-5 text-left">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-[#F59E0B]/12 text-[#B45309]">
            <CalendarDays className="h-4 w-4" strokeWidth={1.75} />
          </span>
          <div>
            <h2 className="font-display text-base font-bold text-[#111317]">
              Активность за 12 недель
            </h2>
            <p className="font-mono text-[11px] text-[#8B93A1] tabular-nums">
              Активных дней: {activeDaysCount}
            </p>
          </div>
        </div>
        <span className="rounded-[9px] border border-[#111317]/[0.08] bg-[#F7F6F2] px-3 py-1 font-mono text-xs font-semibold text-[#111317] tabular-nums">
          {totalActions} действий
        </span>
      </div>

      <div className="overflow-x-auto pb-1">
        <div className="inline-flex items-start gap-3">
          <div className="grid grid-rows-7 gap-2 pt-0.5 font-mono text-[10px] leading-[16px] text-[#8B93A1]">
            {WEEKDAYS.map((dayLabel, idx) => (
              <span key={idx} className="h-4">
                {dayLabel}
              </span>
            ))}
          </div>

          <div
            role="grid"
            aria-label="Тепловая карта активности за 12 недель"
            className="grid grid-flow-col gap-2"
          >
            {weeks.map((week, wIdx) => (
              <div key={wIdx} role="row" className="grid grid-rows-7 gap-2">
                {week.map((day) => {
                  const isSelected = selected?.date === day.date;
                  return (
                    <button
                      key={day.date}
                      type="button"
                      role="gridcell"
                      title={`${day.date}: ${day.count} действий`}
                      aria-label={`${day.date}: ${day.count} действий`}
                      onClick={() => setSelected(day)}
                      onMouseEnter={() => setSelected(day)}
                      onFocus={() => setSelected(day)}
                      className={cn(
                        'h-4 w-4 rounded-[4px] border cursor-pointer transition-transform',
                        isSelected
                          ? 'border-[#111317] ring-2 ring-[#F59E0B]/40'
                          : 'border-[#111317]/[0.08] hover:border-[#111317]/30',
                      )}
                      style={{
                        backgroundColor: LEVEL_COLORS[day.level],
                      }}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#111317]/[0.08] pt-3.5 text-xs">
        <div className="font-mono text-[#5A6270] tabular-nums">
          {selected ? (
            <span>
              <strong className="text-[#111317]">{selected.date}</strong> · {selected.count}{' '}
              действий
            </span>
          ) : (
            'Наведите или нажмите на ячейку для деталей'
          )}
        </div>

        <div className="flex items-center gap-1.5 font-mono text-[10px] text-[#8B93A1]">
          <span>0</span>
          {([0, 1, 2, 3, 4] as const).map((lvl) => (
            <span
              key={lvl}
              className="inline-block h-3.5 w-3.5 rounded-[4px] border border-[#111317]/[0.08]"
              style={{
                backgroundColor: LEVEL_COLORS[lvl],
              }}
            />
          ))}
          <span>10+</span>
        </div>
      </div>
    </section>
  );
}
