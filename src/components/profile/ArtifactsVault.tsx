import { CheckCircle2, Cpu, Lock } from 'lucide-react';
import { getInstrumentArtifacts } from '@/lib/motivation';
import { ArtifactSchematicSvg } from '@/components/courses/CourseSvgSchematics';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import type { UserState } from '@/types/luxlab';

export interface ArtifactsVaultProps {
  userState: UserState;
}

export function ArtifactsVault({ userState }: ArtifactsVaultProps) {
  const artifacts = getInstrumentArtifacts(userState);
  const unlockedCount = artifacts.filter((a) => a.unlocked).length;

  return (
    <section
      aria-label="Витрина светотехнических приборов"
      className="editorial-card rounded-[20px] p-5 sm:p-6 space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-4">
        <div className="flex items-center gap-2.5">
          <Cpu className="h-5 w-5 text-[var(--accent-cyan)]" strokeWidth={2} />
          <h2 className="font-[var(--font-display)] text-lg sm:text-xl font-bold text-[#F8FAFC]">
            Витрина оптических приборов
          </h2>
        </div>
        <Badge variant={unlockedCount === artifacts.length ? 'ok' : 'accent'} className="rounded-full px-3">
          ОТКРЫТО {unlockedCount} / {artifacts.length}
        </Badge>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {artifacts.map((art) => {
          const pct = Math.min(
            100,
            Math.round((art.progressCurrent / Math.max(1, art.progressTarget)) * 100),
          );

          return (
            <article
              key={art.id}
              className={cn(
                'flex flex-col justify-between rounded-[16px] border border-white/10 bg-[#0E131C] p-4 space-y-3.5',
                art.unlocked && 'border-[var(--accent-cyan)]/50 bg-[#131C2A]',
              )}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--accent-primary)]">
                    {art.code} · {art.unitTag}
                  </span>

                  {art.unlocked ? (
                    <Badge variant="ok" className="gap-1">
                      <CheckCircle2 className="h-3 w-3" strokeWidth={2.2} />
                      <span>ОТКРЫТ</span>
                    </Badge>
                  ) : (
                    <Badge variant="neutral" className="gap-1">
                      <Lock className="h-3 w-3" strokeWidth={1.85} />
                      <span>ЗАКРЫТ</span>
                    </Badge>
                  )}
                </div>

                <div className="rounded-[12px] border border-white/10 bg-[#070A10] p-2.5">
                  <ArtifactSchematicSvg
                    artifactId={art.id}
                    unlocked={art.unlocked}
                    className="h-20 w-full"
                  />
                </div>

                <div>
                  <h3 className="font-[var(--font-display)] text-base font-semibold text-[#F8FAFC]">
                    {art.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#C8D1DF]">
                    {art.technicalNote}
                  </p>
                </div>
              </div>

              <div className="space-y-2 border-t border-white/10 pt-3">
                <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-[#C8D1DF] tabular-nums">
                  <span className="truncate">{art.conditionLabel}</span>
                  <span className="shrink-0 font-semibold text-[#F8FAFC]">
                    {art.progressCurrent}/{art.progressTarget}
                  </span>
                </div>
                <Progress
                  value={pct}
                  showTicks={false}
                  indicatorClassName={art.unlocked ? 'bg-[#2FD08F]' : 'bg-[var(--accent-cyan)]'}
                  className="h-1.5 rounded-full"
                />
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
