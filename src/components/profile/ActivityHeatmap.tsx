import { useMemo, useState } from 'react';
import { CalendarDays } from 'lucide-react';
import { getHeatmapDays, type HeatmapDay } from '@/lib/storage';

export interface ActivityHeatmapProps {
  activityByDate: Record<string, number>;
}

const LEVEL_STYLES: Record<HeatmapDay['level'], string> = {
  0: 'rgba(var(--accent-rgb), 0)',
  1: 'rgba(var(--accent-rgb), 0.22)',
  2: 'rgba(var(--accent-rgb), 0.45)',
  3: 'rgba(var(--accent-rgb), 0.72)',
  4: 'rgba(var(--accent-rgb), 1)',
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
    <section className="instrument-card rounded-[12px] p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <CalendarDays className="h-4 w-4 text-[var(--accent-primary)]" strokeWidth={1.75} />
          <h2 className="font-[var(--font-display)] text-sm font-semibold text-[var(--text-primary)]">
            Активность за 12 недель
          </h2>
        </div>
        <span className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
          {totalActions} действий
        </span>
      </div>

      <div className="overflow-x-auto pb-1">
        <div className="inline-flex items-start gap-2">
          <div className="grid grid-rows-7 gap-1 pt-0.5 font-mono text-[9px] leading-[12px] text-[var(--text-muted)]">
            {WEEKDAYS.map((dayLabel, idx) => (
              <span key={idx} className="h-3">
                {dayLabel}
              </span>
            ))}
          </div>

          <div
            role="grid"
            aria-label="Тепловая карта активности за 12 недель"
            className="grid grid-flow-col gap-1"
          >
            {weeks.map((week, wIdx) => (
              <div key={wIdx} role="row" className="grid grid-rows-7 gap-1">
                {week.map((day) => (
                  <button
                    key={day.date}
                    type="button"
                    role="gridcell"
                    title={`${day.date}: ${day.count} действий`}
                    aria-label={`${day.date}: ${day.count} действий`}
                    onClick={() => setSelected(day)}
                    onMouseEnter={() => setSelected(day)}
                    className="h-3 w-3 rounded-[2px] border border-[var(--border-hairline)] bg-[var(--surface-panel)] cursor-pointer"
                    style={{
                      backgroundColor:
                        day.level === 0 ? 'var(--surface-panel)' : LEVEL_STYLES[day.level],
                    }}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-2.5 text-[11px]">
        <div className="font-mono text-[var(--text-secondary)] tabular-nums">
          {selected
            ? `${selected.date} · ${selected.count} действий`
            : 'Нажмите на ячейку для деталей'}
        </div>

        <div className="flex items-center gap-1 font-mono text-[10px] text-[var(--text-muted)]">
          <span>0</span>
          {([0, 1, 2, 3, 4] as const).map((lvl) => (
            <span
              key={lvl}
              className="inline-block h-2.5 w-2.5 rounded-[2px] border border-[var(--border-hairline)]"
              style={{
                backgroundColor: lvl === 0 ? 'var(--surface-panel)' : LEVEL_STYLES[lvl],
              }}
            />
          ))}
          <span>10+</span>
        </div>
      </div>
    </section>
  );
}
