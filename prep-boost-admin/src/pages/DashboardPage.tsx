import React from 'react';

function DashboardPage() {
  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Dashboard</h1>
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8">
        <h2 className="text-lg font-semibold text-gray-900 mb-2">Welcome to PrepBoost Admin</h2>
        <p className="text-gray-500">
          Use the sidebar to manage categories and questions for the PrepBoost platform.
        </p>
      </div>
    </div>
  );
}

export default DashboardPage;
