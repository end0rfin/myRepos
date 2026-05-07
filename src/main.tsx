import React from 'react';
import ReactDOM from 'react-dom/client';
import { AppProviders } from './AppProviders';
import Dashboard from './components/Dashboard';

/**
 * Точка входа приложения
 * 
 * Инициализирует:
 * - Redux store с RTK Query middleware
 * - Keycloak авторизацию через AuthProvider
 * - Корневой компонент приложения
 */

const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('Root element not found. Make sure there is a <div id="root"></div> in your index.html');
}

const root = ReactDOM.createRoot(rootElement);

root.render(
  <React.StrictMode>
    <AppProviders>
      <Dashboard />
    </AppProviders>
  </React.StrictMode>
);
