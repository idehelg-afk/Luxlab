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
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#111317]/[0.08] pb-3.5">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-[11px] bg-[#0284C7]/10 text-[#0284C7]">
            <Cpu className="h-5 w-5" strokeWidth={1.75} />
          </span>
          <div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#111317]">
              Витрина оптических приборов
            </h2>
            <p className="text-xs text-[#5A6270]">
              Коллекция измерительных стендов, открываемых за прохождение курсов и симулятора
            </p>
          </div>
        </div>
        <Badge
          variant={unlockedCount === artifacts.length ? 'ok' : 'accent'}
          className="rounded-[9px] px-3 py-1"
        >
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
                'studio-card flex flex-col justify-between rounded-[20px] p-5 space-y-4',
                art.unlocked && 'border-[#0284C7]/35',
              )}
            >
              <div className="space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[#B45309]">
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

                {/* Dark Optical Diagram Viewport for crisp luminous schematics */}
                <div className="rounded-[14px] border border-[#111317]/[0.10] bg-[#0F1115] px-3 py-3">
                  <ArtifactSchematicSvg
                    artifactId={art.id}
                    unlocked={art.unlocked}
                    surface="dark"
                    className="h-20 w-full"
                  />
                </div>

                <div>
                  <h3 className="font-display text-base font-bold text-[#111317]">
                    {art.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#5A6270]">
                    {art.technicalNote}
                  </p>
                </div>
              </div>

              <div className="space-y-2 border-t border-[#111317]/[0.08] pt-3">
                <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-[#5A6270] tabular-nums">
                  <span className="truncate">{art.conditionLabel}</span>
                  <span className="shrink-0 font-semibold text-[#111317]">
                    {art.progressCurrent}/{art.progressTarget}
                  </span>
                </div>
                <Progress
                  value={pct}
                  showTicks={false}
                  indicatorClassName={art.unlocked ? 'bg-[#16A34A]' : 'bg-[#0284C7]'}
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
