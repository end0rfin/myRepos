import Keycloak, { KeycloakConfig, KeycloakInitOptions, KeycloakLoginOptions, KeycloakLogoutOptions } from 'keycloak-js';

// Конфигурация Keycloak - замените на ваши значения из админ-панели Keycloak
const keycloakConfig: KeycloakConfig = {
  url: 'https://your-keycloak-server.com',
  realm: 'your-realm-name',
  clientId: 'your-client-id',
};

// Опции инициализации
const initOptions: KeycloakInitOptions = {
  // Проверка токена при загрузке приложения
  checkLoginIframe: false, // Отключаем iframe проверку для SPA
  // Минимальное время валидности токена (в секундах) перед необходимостью обновления
  minValidity: 30,
  // onLoad: 'check-sso' - проверяет наличие сессии без редиректа
  // onLoad: 'login-required' - требует авторизацию сразу
  onLoad: 'check-sso',
  // Silent check SSO для проверки сессии без взаимодействия с пользователем
  silentCheckSsoRedirectUri: window.location.origin + '/silent-check-sso.html',
  // Включаем поддержку PKCE для повышенной безопасности
  pkceMethod: 'S256',
};

// Создаём экземпляр Keycloak
export const keycloak = new Keycloak(keycloakConfig);

// Типизированная функция инициализации
export const initKeycloak = async (): Promise<boolean> => {
  try {
    const authenticated = await keycloak.init(initOptions);
    
    if (authenticated) {
      console.log('[Keycloak] Пользователь аутентифицирован');
      
      // Обработчик успешной авторизации
      keycloak.onAuthSuccess = () => {
        console.log('[Keycloak] onAuthSuccess: токен обновлён успешно');
      };
      
      // Обработчик ошибки авторизации
      keycloak.onAuthError = (errorData) => {
        console.error('[Keycloak] onAuthError:', errorData);
      };
      
      // Обработчик истечения токена
      keycloak.onTokenExpired = () => {
        console.log('[Keycloak] onTokenExpired: попытка обновления токена');
        // Пытаемся обновить токен с минимальной валидностью 0 (срочно)
        keycloak.updateToken(0).catch((refreshError) => {
          console.error('[Keycloak] Не удалось обновить токен:', refreshError);
          // Токен не может быть обновлён - перенаправляем на логин
          keycloak.login();
        });
      };
      
      // Обработчик выхода из системы
      keycloak.onAuthLogout = () => {
        console.log('[Keycloak] onAuthLogout: пользователь вышел из системы');
      };
    } else {
      console.log('[Keycloak] Пользователь не аутентифицирован');
    }
    
    return authenticated;
  } catch (error) {
    console.error('[Keycloak] Ошибка инициализации:', error);
    throw error;
  }
};

// Типизированные опции для методов
export interface LoginOptions extends KeycloakLoginOptions {}
export interface LogoutOptions extends KeycloakLogoutOptions {}

// Экспорт типов для использования в других модулях
export type { KeycloakConfig, KeycloakInitOptions };
