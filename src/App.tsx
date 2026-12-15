import { useCallback, useEffect, useState } from 'react';
import {
  buyStreakFreeze,
  loadUserState,
  recordModuleCompleted,
  recordQuestionOutcome,
  recordScenarioWon,
  resetUserState,
  saveUserState,
  setDemoMode,
  setKelvinMode,
} from '@/lib/storage';
import { type ActiveLessonRequest, CourseMapScreen } from '@/components/courses/CourseMapScreen';
import { LessonRunner } from '@/components/courses/LessonRunner';
import { BottomNav } from '@/components/layout/BottomNav';
import { TopInstrumentBar } from '@/components/layout/TopInstrumentBar';
import { ProfileScreen } from '@/components/profile/ProfileScreen';
import { ReignsScreen } from '@/components/reigns/ReignsScreen';
import type { ActiveTab, KelvinMode, LuxQuestion, ReignsScenario, UserState } from '@/types/luxlab';

export function App() {
  const [userState, setUserState] = useState<UserState>(() => loadUserState());
  const [activeTab, setActiveTab] = useState<ActiveTab>('courses');
  const [activeLesson, setActiveLesson] = useState<ActiveLessonRequest | null>(null);
  const [pendingScenarioId, setPendingScenarioId] = useState<string | null>(null);

  useEffect(() => {
    saveUserState(userState);
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-kelvin', userState.kelvinMode);
    }
  }, [userState]);

  const handleChangeKelvin = useCallback((mode: KelvinMode) => {
    setUserState((prev) => setKelvinMode(prev, mode));
  }, []);

  const handleToggleDemoMode = useCallback((enabled: boolean) => {
    setUserState((prev) => setDemoMode(prev, enabled));
  }, []);

  const handleQuestionAnswered = useCallback((question: LuxQuestion, isCorrect: boolean) => {
    setUserState((prev) =>
      recordQuestionOutcome(prev, {
        questionId: question.id,
        isCorrect,
      }),
    );
  }, []);

  const handleLessonComplete = useCallback(() => {
    if (activeLesson?.courseId && activeLesson.moduleNumber !== undefined) {
      const { courseId, moduleNumber } = activeLesson;
      setUserState((prev) => recordModuleCompleted(prev, courseId, moduleNumber));
    }
  }, [activeLesson]);

  const handleScenarioWon = useCallback((scenario: ReignsScenario) => {
    setUserState((prev) => recordScenarioWon(prev, scenario));
  }, []);

  const handleBuyFreeze = useCallback((): { ok: boolean; error?: string } => {
    const purchase = buyStreakFreeze(userState);
    if (purchase.ok) {
      setUserState(purchase.state);
    }
    return { ok: purchase.ok, error: purchase.error };
  }, [userState]);

  const handleResetProgress = useCallback(() => {
    const fresh = resetUserState();
    setUserState(fresh);
    setActiveLesson(null);
  }, []);

  const handleOpenReignsScenario = useCallback((scenarioId: string) => {
    setPendingScenarioId(scenarioId);
    setActiveTab('reigns');
  }, []);

  const handleClearInitialScenario = useCallback(() => {
    setPendingScenarioId(null);
  }, []);

  return (
    <div className="min-h-dvh bg-[var(--surface-chassis)] text-[var(--text-primary)]">
      <TopInstrumentBar
        kelvinMode={userState.kelvinMode}
        streak={userState.streak}
        lux={userState.lux}
        onChangeKelvin={handleChangeKelvin}
      />

      <main className="mx-auto min-h-[calc(100dvh-112px)] max-w-md border-x border-[var(--border-hairline)]/40 px-3.5 pt-4 pb-24">
        {activeLesson ? (
          <LessonRunner
            title={activeLesson.title}
            subtitle={activeLesson.subtitle}
            questions={activeLesson.questions}
            onQuestionAnswered={handleQuestionAnswered}
            onLessonComplete={handleLessonComplete}
            onExit={() => setActiveLesson(null)}
          />
        ) : (
          <>
            {activeTab === 'courses' && (
              <CourseMapScreen
                userState={userState}
                onStartLesson={setActiveLesson}
                onOpenReignsScenario={handleOpenReignsScenario}
              />
            )}

            {activeTab === 'reigns' && (
              <ReignsScreen
                userState={userState}
                initialScenarioId={pendingScenarioId}
                onClearInitialScenario={handleClearInitialScenario}
                onScenarioWon={handleScenarioWon}
                onEnableDemoMode={() => handleToggleDemoMode(true)}
              />
            )}

            {activeTab === 'profile' && (
              <ProfileScreen
                userState={userState}
                onChangeKelvin={handleChangeKelvin}
                onToggleDemoMode={handleToggleDemoMode}
                onBuyFreeze={handleBuyFreeze}
                onResetProgress={handleResetProgress}
              />
            )}
          </>
        )}
      </main>

      {!activeLesson && (
        <BottomNav
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          mistakeCount={userState.mistakeIds.length}
        />
      )}
    </div>
  );
}

export default App;
