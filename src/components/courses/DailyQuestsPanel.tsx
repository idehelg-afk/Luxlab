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
      className="studio-card rounded-[20px] text-left overflow-hidden"
    >
      <div className="flex items-center justify-between gap-2 border-b border-[#111317]/[0.08] px-5 py-3.5">
        <div className="flex items-center gap-2">
          <ClipboardCheck className="h-4 w-4 text-[#D97706]" strokeWidth={1.75} />
          <h2 className="font-display text-sm font-semibold text-[#111317]">
            Ежедневные контракты
          </h2>
        </div>
        <span className="font-mono text-xs font-medium text-[#5A6270] tabular-nums">
          {completedCount} / {quests.length}
        </span>
      </div>

      <div
        className={cn(
          layout === 'inline'
            ? 'grid grid-cols-1 divide-y divide-[#111317]/[0.08] md:grid-cols-3 md:divide-y-0 md:divide-x'
            : 'divide-y divide-[#111317]/[0.08]',
        )}
      >
        {quests.map((quest) => {
          const pct = Math.min(100, Math.round((quest.current / quest.target) * 100));
          const canClaim = quest.completed && !quest.claimed;

          return (
            <div
              key={quest.id}
              className={cn(
                'flex flex-col justify-between p-5 space-y-4 transition-colors duration-200',
                canClaim && 'bg-[#F59E0B]/[0.06]',
              )}
            >
              <div className="space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <span className="text-sm font-semibold text-[#111317]">{quest.title}</span>
                  <span className="shrink-0 font-mono text-xs font-semibold text-[#D97706] tabular-nums">
                    +{quest.rewardLux} лк
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-[#5A6270]">{quest.description}</p>
              </div>

              <div className="space-y-2.5">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between font-mono text-[11px] text-[#5A6270] tabular-nums">
                    <span>+{quest.rewardXp} XP</span>
                    <span className="font-semibold text-[#111317]">
                      {quest.current} / {quest.target}
                    </span>
                  </div>
                  <Progress
                    value={pct}
                    showTicks={false}
                    indicatorClassName={quest.completed ? 'bg-[#16A34A]' : 'bg-[#F59E0B]'}
                    className="h-1.5 rounded-full"
                  />
                </div>

                {quest.claimed ? (
                  <div className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.06em] text-[#16A34A]">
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
