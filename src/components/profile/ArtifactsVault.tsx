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
      className="tactile-card rounded-[14px] p-4 sm:p-5 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Cpu className="h-4 w-4 text-[var(--accent-primary)]" strokeWidth={1.75} />
          <h2 className="font-[var(--font-display)] text-base font-semibold text-[var(--text-primary)]">
            Витрина приборов-артефактов
          </h2>
        </div>
        <Badge variant={unlockedCount === artifacts.length ? 'ok' : 'accent'}>
          ОТКРЫТО {unlockedCount} / {artifacts.length}
        </Badge>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {artifacts.map((art) => {
          const pct = Math.min(
            100,
            Math.round((art.progressCurrent / Math.max(1, art.progressTarget)) * 100),
          );

          return (
            <article
              key={art.id}
              className={cn(
                'instrument-panel flex flex-col justify-between rounded-[12px] p-3.5 space-y-3',
                art.unlocked && 'border-[var(--accent-primary)]/45 bg-[var(--surface-card)]',
              )}
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--accent-primary)]">
                    {art.code} · {art.unitTag}
                  </span>

                  {art.unlocked ? (
                    <Badge variant="ok" className="gap-1">
                      <CheckCircle2 className="h-2.5 w-2.5" strokeWidth={2} />
                      <span>ДОПУСК ПОЛУЧЕН</span>
                    </Badge>
                  ) : (
                    <Badge variant="neutral" className="gap-1">
                      <Lock className="h-2.5 w-2.5" strokeWidth={1.75} />
                      <span>ЗАБЛОКИРОВАНО</span>
                    </Badge>
                  )}
                </div>

                <div className="rounded-[8px] border border-[var(--border-hairline)] bg-[var(--surface-chassis)] p-2">
                  <ArtifactSchematicSvg
                    artifactId={art.id}
                    unlocked={art.unlocked}
                    className="h-16 w-full"
                  />
                </div>

                <div>
                  <h3 className="text-sm font-semibold text-[var(--text-primary)]">{art.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {art.technicalNote}
                  </p>
                </div>
              </div>

              <div className="space-y-1.5 border-t border-[var(--border-hairline)] pt-2.5">
                <div className="flex items-center justify-between gap-2 font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
                  <span className="truncate">{art.conditionLabel}</span>
                  <span className="shrink-0 font-semibold text-[var(--text-primary)]">
                    {art.progressCurrent}/{art.progressTarget}
                  </span>
                </div>
                <Progress value={pct} />
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
