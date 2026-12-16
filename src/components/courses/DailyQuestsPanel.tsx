import { CheckCircle2, ClipboardCheck, Sun } from 'lucide-react';
import { getDailyQuests } from '@/lib/motivation';
import { formatDateKey } from '@/lib/storage';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import type { DailyQuestId, UserState } from '@/types/luxlab';

export interface DailyQuestsPanelProps {
  userState: UserState;
  onClaimQuest: (questId: DailyQuestId) => void;
  layout?: 'rail' | 'inline';
}

export function DailyQuestsPanel({
  userState,
  onClaimQuest,
  layout = 'inline',
}: DailyQuestsPanelProps) {
  const todayKey = formatDateKey();
  const quests = getDailyQuests(userState, todayKey);
  const completedCount = quests.filter((q) => q.completed).length;

  return (
    <section
      aria-label="Ежедневные инженерные контракты"
      className="brilliant-card rounded-[16px] text-left overflow-hidden"
    >
      <div className="flex items-center justify-between gap-2 border-b border-white/[0.08] px-4 py-3 sm:px-5">
        <div className="flex items-center gap-2">
          <ClipboardCheck className="h-4 w-4 text-[#FFB347]" strokeWidth={1.75} />
          <h2 className="font-display text-sm font-semibold text-[#F5F7FA]">
            Задания дня
          </h2>
        </div>
        <span className="font-mono text-xs font-medium text-[#B8C1CC] tabular-nums">
          {completedCount} / {quests.length}
        </span>
      </div>

      {/* Single-layer hairline-divided band (zero nested card boxes) */}
      <div
        className={cn(
          layout === 'inline'
            ? 'grid grid-cols-1 divide-y divide-white/[0.08] md:grid-cols-3 md:divide-y-0 md:divide-x'
            : 'divide-y divide-white/[0.08]',
        )}
      >
        {quests.map((quest) => {
          const pct = Math.min(100, Math.round((quest.current / quest.target) * 100));
          const canClaim = quest.completed && !quest.claimed;

          return (
            <div
              key={quest.id}
              className={cn(
                'flex flex-col justify-between p-4 sm:p-5 space-y-3.5',
                canClaim && 'bg-[#FFB347]/[0.06]',
              )}
            >
              <div className="space-y-1">
                <div className="flex items-start justify-between gap-2">
                  <span className="text-sm font-semibold text-[#F5F7FA]">{quest.title}</span>
                  <span className="shrink-0 font-mono text-xs font-semibold text-[#FFB347] tabular-nums">
                    +{quest.rewardLux} лк
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-[#B8C1CC]">{quest.description}</p>
              </div>

              <div className="space-y-2.5">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between font-mono text-[11px] text-[#B8C1CC] tabular-nums">
                    <span>+{quest.rewardXp} XP</span>
                    <span className="font-semibold text-[#F5F7FA]">
                      {quest.current} / {quest.target}
                    </span>
                  </div>
                  <Progress value={pct} showTicks={false} className="h-1.5 rounded-full" />
                </div>

                {quest.claimed ? (
                  <div className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.06em] text-[#2FD08F]">
                    <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>Награда получена</span>
                  </div>
                ) : canClaim ? (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => onClaimQuest(quest.id)}
                    className="h-9 w-full rounded-[10px] text-xs"
                  >
                    <Sun className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>Забрать +{quest.rewardLux} лк</span>
                  </Button>
                ) : (
                  <Badge variant="neutral" className="w-fit">
                    В работе
                  </Badge>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
