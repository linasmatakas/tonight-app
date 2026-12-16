import React from 'react';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { AvatarColor, type User } from '#shared/types';
import { useAuth } from '../store/useAuth';
import { AuthModal } from './AuthModal';

class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}

const testUser: User = {
  id: 7,
  email: 'owl@example.com',
  displayName: 'Night Owl',
  anonymousAlias: 'Neon Owl',
  useAlias: true,
  isGuest: false,
  avatarColor: AvatarColor.VIOLET,
  location: {
    city: 'Vilnius',
    region: 'Vilnius County',
    country: 'Lithuania',
    displayName: 'Vilnius, Lithuania',
    lat: 54.6872,
    lng: 25.2797,
  },
  notificationsEnabled: false,
  createdAt: new Date('2026-12-01T00:00:00.000Z'),
};

describe('AuthModal logout transition', () => {
  const initialAuthState = useAuth.getState();

  beforeAll(() => {
    vi.stubGlobal('ResizeObserver', ResizeObserverStub);
  });

  afterAll(() => {
    vi.unstubAllGlobals();
  });

  afterEach(() => {
    cleanup();
    useAuth.setState(initialAuthState, true);
  });

  it('replaces the Log Out button with a fresh Sign In submit button without auto-submitting LoginForm', async () => {
    const loginWithEmailSpy = vi.fn();
    const logoutSpy = vi.fn(() => {
      useAuth.setState({ user: undefined });
    });

    useAuth.setState({
      user: testUser,
      loading: false,
      logout: logoutSpy,
      loginWithEmail: loginWithEmailSpy,
    });

    const actionClose = vi.fn();
    render(<AuthModal isOpen onClose={actionClose} />);

    const logoutButton = screen.getByRole('button', { name: 'Log Out' });
    fireEvent.click(logoutButton);

    const signInButton = await screen.findByRole('button', { name: 'Sign In' });
    expect(logoutSpy).toHaveBeenCalledOnce();
    expect(signInButton).not.toBe(logoutButton);
    expect(signInButton.getAttribute('type')).toBe('submit');

    await waitFor(() => {
      expect(screen.queryAllByRole('alert')).toHaveLength(0);
    });
    expect(loginWithEmailSpy).not.toHaveBeenCalled();
  });
});
