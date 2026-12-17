import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { registerPlayer } from '@/lib/playerDatabase';
import { createDefaultUserState } from '@/lib/storage';
import { RegistrationScreen } from '@/components/auth/RegistrationScreen';
import { LeagueLeaderboard } from '@/components/profile/LeagueLeaderboard';

describe('RegistrationScreen & real-player LeagueLeaderboard', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('validates input, registers a new participant by name, and offers claiming an existing profile on duplicate name', async () => {
    const onAuthenticated = vi.fn();

    render(<RegistrationScreen onAuthenticated={onAuthenticated} />);

    const input = screen.getByTestId('registration-name-input');
    const submitBtn = screen.getByTestId('registration-submit');

    // Too short name shows validation error
    fireEvent.change(input, { target: { value: 'А' } });
    fireEvent.click(submitBtn);
    expect(await screen.findByRole('alert')).toHaveTextContent(/минимум 2 символа/i);
    expect(onAuthenticated).not.toHaveBeenCalled();

    // Register a brand-new user
    fireEvent.change(input, { target: { value: 'Анна Светлова' } });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(onAuthenticated).toHaveBeenCalledTimes(1);
    });
    const createdPlayer = onAuthenticated.mock.calls[0][0];
    expect(createdPlayer.name).toBe('Анна Светлова');
    expect(createdPlayer.nameKey).toBe('анна светлова');

    // Seed another player with XP and open a fresh RegistrationScreen to test duplicate claim
    await registerPlayer('Иван Фотон', {
      ...createDefaultUserState(),
      xp: 450,
      streak: 7,
      completedModules: ['base:1', 'base:2'],
    });

    const onClaimed = vi.fn();
    render(<RegistrationScreen onAuthenticated={onClaimed} />);

    const secondInputs = screen.getAllByTestId('registration-name-input');
    const secondSubmits = screen.getAllByTestId('registration-submit');

    fireEvent.change(secondInputs[1], { target: { value: '  иван   фотон ' } });
    fireEvent.click(secondSubmits[1]);

    const duplicatePanel = await screen.findByTestId('registration-duplicate-panel');
    expect(duplicatePanel).toHaveTextContent('Иван Фотон');
    expect(duplicatePanel).toHaveTextContent('450 XP');
    expect(duplicatePanel).toHaveTextContent('Люминесцентная');

    fireEvent.click(screen.getByTestId('registration-claim-existing'));
    expect(onClaimed).toHaveBeenCalledTimes(1);
    expect(onClaimed.mock.calls[0][0].name).toBe('Иван Фотон');
    expect(onClaimed.mock.calls[0][0].xp).toBe(450);
  });

  it('displays only real registered participants in LeagueLeaderboard with zero bots and an empty state for unoccupied leagues', async () => {
    const regA = await registerPlayer('Анна Светлова', {
      ...createDefaultUserState(),
      xp: 240,
      streak: 5,
      completedModules: ['base:1', 'base:2'],
    });
    const regB = await registerPlayer('Дмитрий Лучев', {
      ...createDefaultUserState(),
      xp: 110,
      streak: 2,
      completedModules: ['base:1'],
    });
    expect(regA.status).toBe('created');
    expect(regB.status).toBe('created');
    if (regA.status !== 'created') return;

    render(
      <LeagueLeaderboard
        playerId={regA.player.id}
        userXp={240}
        userName="Анна Светлова"
        userStreak={5}
        completedModulesCount={2}
      />,
    );

    // Wait for real players to load from local registry
    expect(await screen.findByText('Дмитрий Лучев')).toBeInTheDocument();
    expect(screen.getByText('Анна Светлова')).toBeInTheDocument();
    expect(screen.getByTestId('leaderboard-source-badge')).toHaveTextContent('Локальная база');

    // Verify none of the old hardcoded bots appear
    expect(screen.queryByText('Алина Кравцова')).not.toBeInTheDocument();
    expect(screen.queryByText('Даниил Романов')).not.toBeInTheDocument();
    expect(screen.queryByText('Максим Лебедев')).not.toBeInTheDocument();

    // Switch to Laser league -> empty state with XP threshold hint
    fireEvent.click(screen.getByRole('button', { name: 'Лазер.' }));
    const emptyState = await screen.findByTestId('leaderboard-empty-state');
    expect(emptyState).toHaveTextContent(/пока нет участников/i);
    expect(emptyState).toHaveTextContent('1500 XP');
  });
});
