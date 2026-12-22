import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from './lib/queryClient.js';
import { ThemeProvider } from './context/ThemeContext.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { ProtectedRoute } from './components/layout/ProtectedRoute.jsx';

import { LandingPage } from './pages/LandingPage.jsx';
import { PricingPage } from './pages/PricingPage.jsx';
import { AuthPage } from './pages/AuthPage.jsx';
import { DashboardPage } from './pages/DashboardPage.jsx';
import { InventoryPage } from './pages/InventoryPage.jsx';
import { ProductDetailPage } from './pages/ProductDetailPage.jsx';
import { AddProductPage } from './pages/AddProductPage.jsx';
import { SellScanPage } from './pages/SellScanPage.jsx';
import { SalesHistoryPage } from './pages/SalesHistoryPage.jsx';
import { ReportsPage } from './pages/ReportsPage.jsx';
import { StaffPage } from './pages/StaffPage.jsx';
import { BillingPage } from './pages/BillingPage.jsx';
import { SuperAdminPage } from './pages/SuperAdminPage.jsx';
import { SettingsPage } from './pages/SettingsPage.jsx';
import { PhasePlaceholderPage } from './pages/PhasePlaceholderPage.jsx';

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              {/* Public pages */}
              <Route path="/" element={<LandingPage />} />
              <Route path="/pricing" element={<PricingPage />} />
              <Route path="/login" element={<AuthPage mode="login" />} />
              <Route path="/signup" element={<AuthPage mode="signup" />} />

              {/* Authenticated shop pages */}
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute roles={['ADMIN', 'STAFF']}>
                    <DashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/inventory"
                element={
                  <ProtectedRoute roles={['ADMIN', 'STAFF']}>
                    <InventoryPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/inventory/:id"
                element={
                  <ProtectedRoute roles={['ADMIN', 'STAFF']}>
                    <ProductDetailPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/add-product"
                element={
                  <ProtectedRoute roles={['ADMIN']}>
                    <AddProductPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/sell"
                element={
                  <ProtectedRoute roles={['ADMIN', 'STAFF']}>
                    <SellScanPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/sales"
                element={
                  <ProtectedRoute roles={['ADMIN', 'STAFF']}>
                    <SalesHistoryPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/reports"
                element={
                  <ProtectedRoute roles={['ADMIN']}>
                    <ReportsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/staff"
                element={
                  <ProtectedRoute roles={['ADMIN']}>
                    <StaffPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/billing"
                element={
                  <ProtectedRoute roles={['ADMIN']}>
                    <BillingPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/settings"
                element={
                  <ProtectedRoute roles={['ADMIN', 'STAFF']}>
                    <SettingsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/super-admin"
                element={
                  <ProtectedRoute roles={['SUPER_ADMIN']}>
                    <SuperAdminPage />
                  </ProtectedRoute>
                }
              />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
