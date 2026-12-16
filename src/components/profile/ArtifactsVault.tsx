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
      className="space-y-4 text-left"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-3.5">
        <div className="flex items-center gap-2.5">
          <Cpu className="h-5 w-5 text-[#7DD3FC]" strokeWidth={1.75} />
          <h2 className="font-display text-lg sm:text-xl font-bold text-[#F5F7FA]">
            Витрина оптических приборов
          </h2>
        </div>
        <Badge variant={unlockedCount === artifacts.length ? 'ok' : 'accent'} className="rounded-[8px] px-3">
          ОТКРЫТО {unlockedCount} / {artifacts.length}
        </Badge>
      </div>

      {/* Flat single-level instrument cards (zero nested card boxes) */}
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
                'brilliant-card flex flex-col justify-between rounded-[16px] p-5 space-y-4',
                art.unlocked && 'border-[#7DD3FC]/45',
              )}
            >
              <div className="space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[#FFB347]">
                    {art.code} · {art.unitTag}
                  </span>

                  {art.unlocked ? (
                    <Badge variant="ok" className="gap-1">
                      <CheckCircle2 className="h-3 w-3" strokeWidth={1.75} />
                      <span>ОТКРЫТ</span>
                    </Badge>
                  ) : (
                    <Badge variant="neutral" className="gap-1">
                      <Lock className="h-3 w-3" strokeWidth={1.75} />
                      <span>ЗАКРЫТ</span>
                    </Badge>
                  )}
                </div>

                <div className="border-y border-white/[0.08] py-2.5">
                  <ArtifactSchematicSvg
                    artifactId={art.id}
                    unlocked={art.unlocked}
                    className="h-20 w-full"
                  />
                </div>

                <div>
                  <h3 className="font-display text-base font-semibold text-[#F5F7FA]">
                    {art.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#B8C1CC]">
                    {art.technicalNote}
                  </p>
                </div>
              </div>

              <div className="space-y-2 border-t border-white/[0.08] pt-3">
                <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-[#B8C1CC] tabular-nums">
                  <span className="truncate">{art.conditionLabel}</span>
                  <span className="shrink-0 font-semibold text-[#F5F7FA]">
                    {art.progressCurrent}/{art.progressTarget}
                  </span>
                </div>
                <Progress
                  value={pct}
                  showTicks={false}
                  indicatorClassName={art.unlocked ? 'bg-[#2FD08F]' : 'bg-[#7DD3FC]'}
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
