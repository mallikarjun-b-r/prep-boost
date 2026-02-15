import React from 'react';
import { Navigate } from 'react-router-dom';
import { isAuthenticated, isAdmin, clearTokens } from '../services/tokenService';

function AdminRoute({ children }: { children: React.ReactNode }) {
  if (!isAuthenticated()) {
    return <Navigate to="/login" />;
  }

  if (!isAdmin()) {
    clearTokens();
    return <Navigate to="/login" />;
  }

  return <>{children}</>;
}

export default AdminRoute;
