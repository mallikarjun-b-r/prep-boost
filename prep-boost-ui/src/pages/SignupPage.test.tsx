import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import SignupPage from './SignupPage';
import * as authService from '../services/authService';

const mockNavigate = jest.fn();

jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: () => mockNavigate,
  Link: ({ to, children }: { to: string; children: React.ReactNode }) => (
    <a href={to}>{children}</a>
  ),
}));

jest.mock('../services/authService');

const mockedAuthService = authService as jest.Mocked<typeof authService>;

function renderSignupPage() {
  render(<SignupPage />);
}

beforeEach(() => {
  jest.clearAllMocks();
});

test('renders signup form', () => {
  renderSignupPage();
  expect(screen.getByRole('heading', { name: /create your account/i })).toBeInTheDocument();
  expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
  expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /sign up/i })).toBeInTheDocument();
});

test('calls signup API and navigates to /login on success', async () => {
  mockedAuthService.signup.mockResolvedValue({
    id: '1',
    email: 'test@example.com',
    role: 'user',
    created_at: '',
    updated_at: '',
  });

  renderSignupPage();

  await userEvent.type(screen.getByLabelText(/email/i), 'test@example.com');
  await userEvent.type(screen.getByLabelText(/password/i), 'password123');
  await userEvent.click(screen.getByRole('button', { name: /sign up/i }));

  await waitFor(() => {
    expect(mockedAuthService.signup).toHaveBeenCalledWith({
      email: 'test@example.com',
      password: 'password123',
    });
    expect(mockNavigate).toHaveBeenCalledWith('/login');
  });
});

test('displays server error on failure', async () => {
  mockedAuthService.signup.mockRejectedValue(new Error('email already exists'));

  renderSignupPage();

  await userEvent.type(screen.getByLabelText(/email/i), 'test@example.com');
  await userEvent.type(screen.getByLabelText(/password/i), 'password123');
  await userEvent.click(screen.getByRole('button', { name: /sign up/i }));

  await waitFor(() => {
    expect(screen.getByRole('alert')).toHaveTextContent('email already exists');
  });
});

test('disables button while loading', async () => {
  let resolveSignup: (value: any) => void;
  mockedAuthService.signup.mockImplementation(
    () => new Promise((resolve) => { resolveSignup = resolve; })
  );

  renderSignupPage();

  await userEvent.type(screen.getByLabelText(/email/i), 'test@example.com');
  await userEvent.type(screen.getByLabelText(/password/i), 'password123');
  await userEvent.click(screen.getByRole('button', { name: /sign up/i }));

  expect(screen.getByRole('button')).toBeDisabled();

  resolveSignup!({
    id: '1',
    email: 'test@example.com',
    role: 'user',
    created_at: '',
    updated_at: '',
  });

  await waitFor(() => {
    expect(screen.getByRole('button')).not.toBeDisabled();
  });
});
