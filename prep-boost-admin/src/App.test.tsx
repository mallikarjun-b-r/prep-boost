import React from 'react';
import { render, screen } from '@testing-library/react';
import App from './App';
import * as tokenService from './services/tokenService';

jest.mock('./services/tokenService');

const mockedTokenService = tokenService as jest.Mocked<typeof tokenService>;

beforeEach(() => {
  window.history.pushState({}, '', '/');
});

test('unauthenticated user sees login page', () => {
  mockedTokenService.isAuthenticated.mockReturnValue(false);
  render(<App />);
  expect(screen.getByRole('heading', { name: /prepboost admin/i })).toBeInTheDocument();
});

test('authenticated admin user sees dashboard', () => {
  mockedTokenService.isAuthenticated.mockReturnValue(true);
  mockedTokenService.isAdmin.mockReturnValue(true);
  render(<App />);
  expect(screen.getByRole('heading', { name: /dashboard/i })).toBeInTheDocument();
});
