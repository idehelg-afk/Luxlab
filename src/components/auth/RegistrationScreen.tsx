import { type FormEvent, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  Cloud,
  Database,
  Flame,
  Sun,
  UserCheck,
  Users,
  Zap,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  fetchLeaderboard,
  getLocalLeaderboardPlayers,
  isCloudDatabaseConfigured,
  registerPlayer,
  validatePlayerName,
} from '@/lib/playerDatabase';
import { createDefaultUserState, getLeagueForXp } from '@/lib/storage';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { PlayerRecord, UserState } from '@/types/luxlab';

export interface RegistrationScreenProps {
  initialState?: UserState;
  onAuthenticated: (player: PlayerRecord) => void;
}

export function RegistrationScreen({
  initialState,
  onAuthenticated,
}: RegistrationScreenProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [existingPlayer, setExistingPlayer] = useState<PlayerRecord | null>(null);
  const [dbSource, setDbSource] = useState<'supabase' | 'local'>(() =>
    isCloudDatabaseConfigured() ? 'supabase' : 'local',
  );
  const [participantsCount, setParticipantsCount] = useState<number>(() =>
    isCloudDatabaseConfigured() ? 0 : getLocalLeaderboardPlayers().length,
  );

  useEffect(() => {
    if (!isCloudDatabaseConfigured()) return;
    let cancelled = false;
    void fetchLeaderboard().then((result) => {
      if (cancelled) return;
      setDbSource(result.source);
      setParticipantsCount(result.players.length);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    const validation = validatePlayerName(name);
    if (!validation.ok) {
      setError(validation.error);
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      const baseState = initialState ?? createDefaultUserState();
      const result = await registerPlayer(validation.normalized, baseState);
      setDbSource(result.source);

      if (result.status === 'exists') {
        setExistingPlayer(result.existing);
        return;
      }

      onAuthenticated(result.player);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Не удалось выполнить регистрацию. Попробуйте ещё раз.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleClaimExisting = () => {
    if (!existingPlayer) return;
    onAuthenticated(existingPlayer);
  };

  const handleChooseAnotherName = () => {
    setExistingPlayer(null);
    setError(null);
    requestAnimationFrame(() => {
      inputRef.current?.focus();
      inputRef.current?.select();
    });
  };

  const existingLeague = existingPlayer ? getLeagueForXp(existingPlayer.xp) : null;

  return (
    <div className="flex min-h-dvh w-full flex-col items-center justify-center bg-[#F7F6F2] px-5 py-10 text-[#111317]">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, ease: 'easeOut' }}
        className="studio-card w-full max-w-[468px] rounded-[24px] p-6 sm:p-8 space-y-6 text-left"
      >
        {/* Studio brand header */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-[#F59E0B]/14 text-[#B45309]">
                <Sun className="h-4 w-4" strokeWidth={1.75} />
              </span>
              <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5A6270]">
                LUXLAB · СТУДИЯ СВЕТОТЕХНИКИ
              </span>
            </div>
          </div>

          <div className="space-y-1.5">
            <h1 className="font-display text-2xl sm:text-[28px] font-bold tracking-[-0.03em] text-[#111317]">
              Регистрация участника
            </h1>
            <p className="text-sm leading-relaxed text-[#5A6270]">
              Введите имя, чтобы сохранять прогресс и участвовать в рейтинге лиг
            </p>
          </div>

          {/* Database status & real participants count */}
          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            <Badge variant={dbSource === 'supabase' ? 'science' : 'neutral'}>
              {dbSource === 'supabase' ? (
                <Cloud className="h-3 w-3" strokeWidth={1.75} />
              ) : (
                <Database className="h-3 w-3" strokeWidth={1.75} />
              )}
              <span>
                {dbSource === 'supabase'
                  ? 'Облачная база Supabase'
                  : 'Локальная база устройства'}
              </span>
            </Badge>

            {participantsCount > 0 && (
              <Badge variant="accent" data-testid="registration-participants-count">
                <Users className="h-3 w-3" strokeWidth={1.75} />
                <span>Участников: {participantsCount}</span>
              </Badge>
            )}
          </div>
        </div>

        {/* Name registration form */}
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4" noValidate>
          <div className="space-y-2">
            <label
              htmlFor="registration-name"
              className="block font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[#5A6270]"
            >
              Ваше имя
            </label>
            <input
              ref={inputRef}
              id="registration-name"
              type="text"
              value={name}
              maxLength={32}
              autoComplete="name"
              autoFocus
              aria-label="Ваше имя"
              data-testid="registration-name-input"
              placeholder="Например, Алексей Смирнов"
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError(null);
                if (existingPlayer) setExistingPlayer(null);
              }}
              className="h-12 w-full rounded-[12px] border border-[#111317]/[0.14] bg-[#F7F6F2] px-4 text-sm font-medium text-[#111317] placeholder:text-[#8B93A1] transition-colors focus:border-[#F59E0B] focus:bg-white focus:outline-none"
            />
            <div className="flex items-center justify-between font-mono text-[11px] text-[#8B93A1] tabular-nums">
              <span>2–32 символа · без пароля и почты</span>
              <span>{name.trim().length}/32</span>
            </div>
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-[12px] border border-[#DC2626]/25 bg-[#DC2626]/[0.06] px-3.5 py-2.5 text-xs font-medium text-[#DC2626]"
            >
              {error}
            </p>
          )}

          <Button
            type="submit"
            variant="primary"
            size="lg"
            disabled={submitting}
            data-testid="registration-submit"
            className="h-12 w-full rounded-[14px] text-sm"
          >
            <span>{submitting ? 'Проверяем профиль...' : 'Войти в студию'}</span>
            {!submitting && <ArrowRight className="h-4 w-4" strokeWidth={1.75} />}
          </Button>
        </form>

        {/* Duplicate profile confirmation panel */}
        <AnimatePresence>
          {existingPlayer && existingLeague && (
            <motion.div
              key="duplicate-panel"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              data-testid="registration-duplicate-panel"
              className="space-y-4 rounded-[16px] border border-[#F59E0B]/40 bg-[#F7F6F2] p-4"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[#B45309]">
                    <UserCheck className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>Имя уже зарегистрировано</span>
                  </span>
                  <Badge variant="accent">{existingLeague.name}</Badge>
                </div>
                <p className="text-xs leading-relaxed text-[#5A6270]">
                  Найден существующий профиль. Вы можете продолжить с его прогрессом или выбрать
                  другое имя.
                </p>
              </div>

              <div className="rounded-[12px] border border-[#111317]/[0.08] bg-white p-3.5 space-y-2.5">
                <div className="font-display text-base font-bold text-[#111317]">
                  {existingPlayer.name}
                </div>
                <div className="flex flex-wrap items-center gap-4 font-mono text-xs text-[#5A6270] tabular-nums">
                  <span className="inline-flex items-center gap-1">
                    <Zap className="h-3.5 w-3.5 text-[#0284C7]" strokeWidth={1.75} />
                    <strong className="text-[#111317]">{existingPlayer.xp} XP</strong>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Flame className="h-3.5 w-3.5 text-[#DC2626]" strokeWidth={1.75} />
                    <strong className="text-[#111317]">{existingPlayer.streak} дн.</strong>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Award className="h-3.5 w-3.5 text-[#16A34A]" strokeWidth={1.75} />
                    <span>Модулей: {existingPlayer.completedModulesCount}</span>
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row">
                <Button
                  type="button"
                  variant="primary"
                  size="md"
                  data-testid="registration-claim-existing"
                  onClick={handleClaimExisting}
                  className="flex-1 rounded-[12px]"
                >
                  Войти в этот профиль
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="md"
                  onClick={handleChooseAnotherName}
                  className="flex-1 rounded-[12px]"
                >
                  Ввести другое имя
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
