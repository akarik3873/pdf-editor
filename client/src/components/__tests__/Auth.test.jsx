import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock supabaseClient before importing the component
vi.mock('../../supabaseClient', () => ({
  supabase: {
    auth: {
      signInWithPassword: vi.fn(),
      signUp: vi.fn(),
    },
  },
  isSupabaseConfigured: vi.fn(() => true),
}));

// Mock the CSS import
vi.mock('../../styles/Auth.css', () => ({}));

import Auth from '../Auth';
import { supabase, isSupabaseConfigured } from '../../supabaseClient';

describe('Auth', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    isSupabaseConfigured.mockReturnValue(true);
  });

  it('renders the sign-in form by default', () => {
    render(<Auth />);

    expect(screen.getByRole('heading', { name: /sign in/i })).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Email')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Password')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /sign in/i })).toBeInTheDocument();
    expect(screen.getByText(/need an account\? sign up/i)).toBeInTheDocument();
  });

  it('toggles to sign-up mode when the link is clicked', async () => {
    const user = userEvent.setup();
    render(<Auth />);

    await user.click(screen.getByText(/need an account\? sign up/i));

    expect(screen.getByRole('heading', { name: /create account/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /sign up/i })).toBeInTheDocument();
    expect(screen.getByText(/have an account\? sign in/i)).toBeInTheDocument();
  });

  it('toggles back to sign-in mode from sign-up mode', async () => {
    const user = userEvent.setup();
    render(<Auth />);

    // Go to sign-up
    await user.click(screen.getByText(/need an account\? sign up/i));
    expect(screen.getByRole('heading', { name: /create account/i })).toBeInTheDocument();

    // Go back to sign-in
    await user.click(screen.getByText(/have an account\? sign in/i));
    expect(screen.getByRole('heading', { name: /sign in/i })).toBeInTheDocument();
  });

  it('calls supabase.auth.signInWithPassword on sign-in submit', async () => {
    supabase.auth.signInWithPassword.mockResolvedValue({ error: null });
    const user = userEvent.setup();

    render(<Auth />);

    await user.type(screen.getByPlaceholderText('Email'), 'test@example.com');
    await user.type(screen.getByPlaceholderText('Password'), 'secret123');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(supabase.auth.signInWithPassword).toHaveBeenCalledWith({
      email: 'test@example.com',
      password: 'secret123',
    });
  });

  it('calls supabase.auth.signUp on sign-up submit', async () => {
    supabase.auth.signUp.mockResolvedValue({ error: null });
    const user = userEvent.setup();

    render(<Auth />);

    // Switch to sign-up mode
    await user.click(screen.getByText(/need an account\? sign up/i));

    await user.type(screen.getByPlaceholderText('Email'), 'new@example.com');
    await user.type(screen.getByPlaceholderText('Password'), 'newpass123');
    await user.click(screen.getByRole('button', { name: /sign up/i }));

    expect(supabase.auth.signUp).toHaveBeenCalledWith({
      email: 'new@example.com',
      password: 'newpass123',
    });
  });

  it('displays an error message when auth fails', async () => {
    supabase.auth.signInWithPassword.mockResolvedValue({
      error: { message: 'Invalid login credentials' },
    });
    const user = userEvent.setup();

    render(<Auth />);

    await user.type(screen.getByPlaceholderText('Email'), 'bad@example.com');
    await user.type(screen.getByPlaceholderText('Password'), 'wrongpass');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByText('Invalid login credentials')).toBeInTheDocument();
  });

  it('displays a fallback error message when error.message is missing', async () => {
    supabase.auth.signInWithPassword.mockResolvedValue({
      error: {},
    });
    const user = userEvent.setup();

    render(<Auth />);

    await user.type(screen.getByPlaceholderText('Email'), 'bad@example.com');
    await user.type(screen.getByPlaceholderText('Password'), 'wrongpass');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByText('Auth failed')).toBeInTheDocument();
  });

  it('shows a config warning when Supabase is not configured', () => {
    isSupabaseConfigured.mockReturnValue(false);

    render(<Auth />);

    expect(screen.getByText(/supabase keys are not configured/i)).toBeInTheDocument();
  });
});
