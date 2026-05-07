import React from 'react';

/**
 * Компонент для защиты приватных роутов
 * 
 * Использование с React Router v6+:
 * 
 * import { Routes, Route, Navigate } from 'react-router-dom';
 * import { ProtectedRoute } from './ProtectedRoute';
 * import Dashboard from './components/Dashboard';
 * 
 * function AppRoutes() {
 *   return (
 *     <Routes>
 *       <Route path="/login" element={<LoginPage />} />
 *       <Route
 *         path="/dashboard"
 *         element={
 *           <ProtectedRoute>
 *             <Dashboard />
 *           </ProtectedRoute>
 *         }
 *       />
 *       <Route path="*" element={<Navigate to="/dashboard" replace />} />
 *     </Routes>
 *   );
 * }
 */

import { ReactNode, useEffect } from 'react';
import { useAuth } from '../components/AuthProvider';

interface ProtectedRouteProps {
  children: ReactNode;
  fallback?: ReactNode;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  fallback = null,
}) => {
  const { authenticated, initialized, login } = useAuth();

  useEffect(() => {
    if (initialized && !authenticated) {
      // Перенаправляем на страницу входа Keycloak
      login();
    }
  }, [initialized, authenticated, login]);

  // Показываем fallback во время инициализации или если не аутентифицирован
  if (!initialized || !authenticated) {
    return fallback ? (
      <>{fallback}</>
    ) : (
      <div style={{ padding: '40px', textAlign: 'center' }}>
        <p>Загрузка...</p>
      </div>
    );
  }

  // Пользователь аутентифицирован - рендерим дочерние компоненты
  return <>{children}</>;
};

export default ProtectedRoute;
