import React, { ReactNode } from 'react';
import { Provider as ReduxProvider } from 'react-redux';
import { AuthProvider } from './components/AuthProvider';
import { setupStore } from './store/store';

interface AppProvidersProps {
  children: ReactNode;
}

/**
 * Корневой провайдер приложения
 * 
 * Оборачивает приложение в необходимые контексты:
 * - Redux Provider для управления состоянием
 * - AuthProvider для управления авторизацией через Keycloak
 */
export const AppProviders: React.FC<AppProvidersProps> = ({ children }) => {
  const store = setupStore();

  return (
    <ReduxProvider store={store}>
      <AuthProvider
        onAuthenticated={() => {
          console.log('[App] Пользователь успешно аутентифицирован');
          // Здесь можно выполнить дополнительные действия после авторизации
          // например, загрузить профиль пользователя или инициализировать другие сервисы
        }}
        onError={(error) => {
          console.error('[App] Ошибка авторизации:', error);
          // Здесь можно показать уведомление пользователю
          // или перенаправить на страницу ошибки
        }}
      >
        {children}
      </AuthProvider>
    </ReduxProvider>
  );
};

export default AppProviders;
