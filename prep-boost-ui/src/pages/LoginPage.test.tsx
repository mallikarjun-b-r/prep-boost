import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import LoginPage from './LoginPage';
import * as authService from '../services/authService';
import * as tokenService from '../services/tokenService';

const mockNavigate = jest.fn();

jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: () => mockNavigate,
  Link: ({ to, children }: { to: string; children: React.ReactNode }) => (
    <a href={to}>{children}</a>
  ),
}));

jest.mock('../services/authService');
jest.mock('../services/tokenService');

const mockedAuthService = authService as jest.Mocked<typeof authService>;
const mockedTokenService = tokenService as jest.Mocked<typeof tokenService>;

function renderLoginPage() {
  render(<LoginPage />);
}

beforeEach(() => {
  jest.clearAllMocks();
});

test('renders login form', () => {
  renderLoginPage();
  expect(screen.getByRole('heading', { name: /welcome back/i })).toBeInTheDocument();
  expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
  expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /log in/i })).toBeInTheDocument();
});

test('calls login API, stores tokens, and navigates to / on success', async () => {
  const tokens = { access_token: 'at', refresh_token: 'rt' };
  mockedAuthService.login.mockResolvedValue(tokens);

  renderLoginPage();

  await userEvent.type(screen.getByLabelText(/email/i), 'test@example.com');
  await userEvent.type(screen.getByLabelText(/password/i), 'password123');
  await userEvent.click(screen.getByRole('button', { name: /log in/i }));

  await waitFor(() => {
    expect(mockedAuthService.login).toHaveBeenCalledWith({
      email: 'test@example.com',
      password: 'password123',
    });
    expect(mockedTokenService.storeTokens).toHaveBeenCalledWith(tokens);
    expect(mockNavigate).toHaveBeenCalledWith('/');
  });
});

test('displays server error on failure', async () => {
  mockedAuthService.login.mockRejectedValue(new Error('invalid credentials'));

  renderLoginPage();

  await userEvent.type(screen.getByLabelText(/email/i), 'test@example.com');
  await userEvent.type(screen.getByLabelText(/password/i), 'password123');
  await userEvent.click(screen.getByRole('button', { name: /log in/i }));

  await waitFor(() => {
    expect(screen.getByRole('alert')).toHaveTextContent('invalid credentials');
  });
});

test('disables button while loading', async () => {
  let resolveLogin: (value: any) => void;
  mockedAuthService.login.mockImplementation(
    () => new Promise((resolve) => { resolveLogin = resolve; })
  );

  renderLoginPage();

  await userEvent.type(screen.getByLabelText(/email/i), 'test@example.com');
  await userEvent.type(screen.getByLabelText(/password/i), 'password123');
  await userEvent.click(screen.getByRole('button', { name: /log in/i }));

  expect(screen.getByRole('button')).toBeDisabled();

  resolveLogin!({ access_token: 'at', refresh_token: 'rt' });

  await waitFor(() => {
    expect(screen.getByRole('button')).not.toBeDisabled();
  });
});
