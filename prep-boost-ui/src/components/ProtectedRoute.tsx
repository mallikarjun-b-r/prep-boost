import React from 'react';
import { Navigate } from 'react-router-dom';
import { isAuthenticated } from '../services/tokenService';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  if (!isAuthenticated()) {
    return <Navigate to="/login" />;
  }
  return <>{children}</>;
}

export default ProtectedRoute;
