import { useMemo, useState } from 'react';
import { CalendarDays } from 'lucide-react';
import { getHeatmapDays, type HeatmapDay } from '@/lib/storage';

export interface ActivityHeatmapProps {
  activityByDate: Record<string, number>;
}

const LEVEL_STYLES: Record<HeatmapDay['level'], string> = {
  0: 'rgba(34, 211, 238, 0)',
  1: 'rgba(34, 211, 238, 0.25)',
  2: 'rgba(34, 211, 238, 0.50)',
  3: 'rgba(245, 166, 35, 0.78)',
  4: 'rgba(245, 166, 35, 1)',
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

  return (
    <section className="editorial-card rounded-[20px] p-5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <CalendarDays className="h-4 w-4 text-[var(--accent-cyan)]" strokeWidth={2} />
          <h2 className="font-[var(--font-display)] text-base font-bold text-[#F8FAFC]">
            Активность за 12 недель
          </h2>
        </div>
        <span className="font-mono text-xs text-[#C8D1DF] tabular-nums">
          {totalActions} действий
        </span>
      </div>

      <div className="overflow-x-auto pb-1">
        <div className="inline-flex items-start gap-2.5">
          <div className="grid grid-rows-7 gap-1.5 pt-0.5 font-mono text-[10px] leading-[14px] text-[#C8D1DF]">
            {WEEKDAYS.map((dayLabel, idx) => (
              <span key={idx} className="h-3.5">
                {dayLabel}
              </span>
            ))}
          </div>

          <div
            role="grid"
            aria-label="Тепловая карта активности за 12 недель"
            className="grid grid-flow-col gap-1.5"
          >
            {weeks.map((week, wIdx) => (
              <div key={wIdx} role="row" className="grid grid-rows-7 gap-1.5">
                {week.map((day) => (
                  <button
                    key={day.date}
                    type="button"
                    role="gridcell"
                    title={`${day.date}: ${day.count} действий`}
                    aria-label={`${day.date}: ${day.count} действий`}
                    onClick={() => setSelected(day)}
                    onMouseEnter={() => setSelected(day)}
                    className="h-3.5 w-3.5 rounded-[3px] border border-white/10 bg-[#0E131C] cursor-pointer"
                    style={{
                      backgroundColor:
                        day.level === 0 ? '#0E131C' : LEVEL_STYLES[day.level],
                    }}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-white/10 pt-3 text-xs">
        <div className="font-mono text-[#C8D1DF] tabular-nums">
          {selected
            ? `${selected.date} · ${selected.count} действий`
            : 'Нажмите на ячейку для деталей'}
        </div>

        <div className="flex items-center gap-1.5 font-mono text-[10px] text-[#C8D1DF]">
          <span>0</span>
          {([0, 1, 2, 3, 4] as const).map((lvl) => (
            <span
              key={lvl}
              className="inline-block h-3 w-3 rounded-[3px] border border-white/10"
              style={{
                backgroundColor: lvl === 0 ? '#0E131C' : LEVEL_STYLES[lvl],
              }}
            />
          ))}
          <span>10+</span>
        </div>
      </div>
    </section>
  );
}
