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
  expect(screen.getByRole('heading', { name: /welcome back/i })).toBeInTheDocument();
});

test('authenticated user sees home page', () => {
  mockedTokenService.isAuthenticated.mockReturnValue(true);
  render(<App />);
  expect(screen.getByRole('heading', { name: /welcome/i })).toBeInTheDocument();
});
