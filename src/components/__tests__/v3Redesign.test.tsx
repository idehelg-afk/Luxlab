import fs from 'node:fs';
import path from 'node:path';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { COURSES, REIGNS_SCENARIOS } from '@/data/contentLoader';
import { createDefaultUserState } from '@/lib/storage';
import { CourseMapScreen } from '@/components/courses/CourseMapScreen';
import {
  ReignsCardBack,
  ReignsCharacterPortrait,
  ReignsSceneBackdrop,
} from '@/components/reigns/ReignsArtwork';
import { ReignsScreen } from '@/components/reigns/ReignsScreen';

function collectSourceFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...collectSourceFiles(full));
    } else if (/\.(ts|tsx|css)$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

describe('LuxLab v3 Redesign — Artwork, Reigns Flow, Editorial CourseMap & Guardrails', () => {
  it('renders ReignsSceneBackdrop for all 3 scenarios, ReignsCardBack, and unique portraits for all 27 roles', () => {
    for (const scenario of REIGNS_SCENARIOS) {
      const { container, unmount } = render(
        <ReignsSceneBackdrop scenarioId={scenario.id} />,
      );
      expect(container.querySelector('svg')).toBeInTheDocument();
      expect(
        container.querySelector(`[data-testid="reigns-scene-${scenario.id}"]`),
      ).toBeInTheDocument();
      unmount();
    }

    const { container: backContainer, unmount: unmountBack } = render(<ReignsCardBack />);
    expect(backContainer.querySelector('svg')).toBeInTheDocument();
    expect(backContainer.querySelector('[data-testid="reigns-card-back"]')).toBeInTheDocument();
    unmountBack();

    const uniqueRoles = new Set<string>();
    const renderedSignatures = new Set<string>();

    for (const scenario of REIGNS_SCENARIOS) {
      for (const card of scenario.cards) {
        uniqueRoles.add(card.role);
        const { container, unmount } = render(
          <ReignsCharacterPortrait role={card.role} scenarioId={scenario.id} />,
        );
        const svg = container.querySelector('svg');
        expect(svg).toBeInTheDocument();
        renderedSignatures.add(
          `${svg?.getAttribute('data-archetype') ?? ''}:${svg?.getAttribute('data-palette') ?? ''}`,
        );
        unmount();
      }
    }

    expect(uniqueRoles.size).toBe(27);
    // Ensure distinct visual variety across roles (at least 12 distinct archetype+palette variants)
    expect(renderedSignatures.size).toBeGreaterThanOrEqual(12);
  });

  it('supports full ReignsScreen flow: 3 posters -> play -> formula toggle -> choice -> feedback', () => {
    const userState = createDefaultUserState();
    const onScenarioWon = vi.fn();

    render(
      <ReignsScreen
        userState={userState}
        onScenarioWon={onScenarioWon}
        onEnableDemoMode={() => {}}
        onUnlockScenarioWithLux={() => ({ ok: false, error: 'Недостаточно Люксов' })}
      />,
    );

    // All 3 scenario posters should be visible
    for (const scenario of REIGNS_SCENARIOS) {
      expect(screen.getByText(scenario.title)).toBeInTheDocument();
      expect(
        screen.getByTestId(`reigns-poster-${scenario.id}`),
      ).toBeInTheDocument();
    }

    // Launch the first unlocked scenario
    const firstScenario = REIGNS_SCENARIOS[0];
    const firstCard = firstScenario.cards[0];
    const secondCard = firstScenario.cards[1];

    fireEvent.click(screen.getByRole('button', { name: /Играть|Запустить/i }));

    // Active game shows scenario backdrop, card prompt, role, and formula toggle
    expect(screen.getByTestId(`reigns-scene-${firstScenario.id}`)).toBeInTheDocument();
    expect(screen.getByText(firstCard.prompt)).toBeInTheDocument();
    expect(screen.getByText(firstCard.role)).toBeInTheDocument();

    // Formula hint is collapsed by default and toggles on click
    expect(screen.queryByText(firstCard.formulaHint)).not.toBeInTheDocument();
    const formulaToggle = screen.getByRole('button', { name: /Формула/i });
    fireEvent.click(formulaToggle);
    expect(screen.getByText(firstCard.formulaHint)).toBeInTheDocument();
    fireEvent.click(formulaToggle);
    expect(screen.queryByText(firstCard.formulaHint)).not.toBeInTheDocument();

    // Choose left option -> shows reigns-feedback and advances to next card
    fireEvent.click(screen.getByRole('button', { name: new RegExp(firstCard.left.label) }));
    expect(screen.getByTestId('reigns-feedback')).toHaveTextContent(firstCard.left.feedback);
    expect(screen.getByText(secondCard.prompt)).toBeInTheDocument();
  });

  it('renders CourseMapScreen with 5 spectral course tabs, collapsible daily quests, and without 3-column overload', () => {
    const userState = createDefaultUserState();
    const { container } = render(
      <CourseMapScreen
        userState={userState}
        onStartLesson={() => {}}
        onOpenReignsScenario={() => {}}
        onClaimQuest={() => {}}
        onUnlockScenarioWithLux={() => ({ ok: true })}
      />,
    );

    // No 3-column 304px telemetry rail overload
    expect(container.innerHTML).not.toContain('304px');

    // All 5 courses rendered as role="tab" inside role="tablist"
    const tablist = screen.getByRole('tablist', { name: /Выбор курса/i });
    expect(tablist).toBeInTheDocument();
    const tabs = screen.getAllByRole('tab');
    expect(tabs).toHaveLength(COURSES.length);

    // Daily quests bar starts collapsed and expands on click
    const questsToggle = screen.getByRole('button', { name: /Задания дня/i });
    expect(questsToggle).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByLabelText('Ежедневные инженерные контракты')).not.toBeInTheDocument();

    fireEvent.click(questsToggle);
    expect(questsToggle).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByLabelText('Ежедневные инженерные контракты')).toBeInTheDocument();
  });

  it('enforces design guardrails across src/: zero emoji and zero forbidden purple/violet/fuchsia/indigo colors', () => {
    const srcRoot = path.resolve(__dirname, '../..');
    const files = collectSourceFiles(srcRoot);
    expect(files.length).toBeGreaterThan(10);

    const forbiddenColorRe = new RegExp(
      `\\b(${['pur' + 'ple', 'vio' + 'let', 'fuch' + 'sia', 'ind' + 'igo'].join('|')})\\b`,
      'i',
    );
    const emojiRe = /\p{Emoji_Presentation}/u;

    const violations: string[] = [];

    for (const file of files) {
      if (file.endsWith('v3Redesign.test.tsx')) continue;
      const content = fs.readFileSync(file, 'utf8');
      const rel = path.relative(srcRoot, file);

      const colorMatch = content.match(forbiddenColorRe);
      if (colorMatch) {
        violations.push(`${rel}: forbidden color "${colorMatch[0]}"`);
      }

      const emojiMatch = content.match(emojiRe);
      if (emojiMatch) {
        violations.push(`${rel}: forbidden emoji "${emojiMatch[0]}"`);
      }
    }

    expect(violations).toEqual([]);
  });
});
