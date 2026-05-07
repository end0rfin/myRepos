import { createContext, useContext, useEffect, useState, useCallback, ReactNode } from 'react';
import { keycloak, initKeycloak, LoginOptions, LogoutOptions } from '../services/keycloak';

// Типы для контекста авторизации
interface AuthContextType {
  keycloak: typeof keycloak | null;
  authenticated: boolean;
  initialized: boolean;
  login: (options?: LoginOptions) => void;
  logout: (options?: LogoutOptions, redirectUri?: string) => void;
  getToken: () => Promise<string | undefined>;
  refreshToken: () => Promise<boolean>;
  user: typeof keycloak.tokenParsed | null;
}

// Создаём контекст с начальным значением null
const AuthContext = createContext<AuthContextType | null>(null);

// Пропсы для провайдера
interface AuthProviderProps {
  children: ReactNode;
  onAuthenticated?: () => void;
  onError?: (error: Error) => void;
}

/**
 * AuthProvider - React Context Provider для управления состоянием авторизации
 * 
 * Особенности:
 * - Инициализирует Keycloak при монтировании компонента
 * - Предоставляет методы для логина/логаута через контекст
 * - Отслеживает состояние токена и автоматически обновляет его
 * - Не хранит токен в localStorage/sessionStorage (только в памяти Keycloak)
 */
export const AuthProvider: React.FC<AuthProviderProps> = ({
  children,
  onAuthenticated,
  onError,
}) => {
  const [initialized, setInitialized] = useState<boolean>(false);
  const [authenticated, setAuthenticated] = useState<boolean>(false);
  const [instance, setInstance] = useState<typeof keycloak | null>(null);

  // Инициализация Keycloak при монтировании
  useEffect(() => {
    let isMounted = true;

    const initialize = async () => {
      try {
        await initKeycloak();
        
        if (isMounted) {
          setInstance(keycloak);
          setAuthenticated(keycloak.authenticated ?? false);
          setInitialized(true);
          
          if (keycloak.authenticated && onAuthenticated) {
            onAuthenticated();
          }
        }
      } catch (error) {
        console.error('[AuthProvider] Ошибка инициализации Keycloak:', error);
        if (isMounted && onError) {
          onError(error instanceof Error ? error : new Error('Keycloak initialization failed'));
        }
        setInitialized(true);
      }
    };

    initialize();

    // Подписка на события Keycloak
    const handleAuthSuccess = () => {
      if (isMounted) {
        setAuthenticated(true);
      }
    };

    const handleAuthError = () => {
      if (isMounted) {
        setAuthenticated(false);
      }
    };

    const handleTokenExpired = () => {
      console.log('[AuthProvider] Токен истёк, попытка обновления...');
      if (isMounted) {
        keycloak.updateToken(30).catch(() => {
          console.error('[AuthProvider] Не удалось обновить токен');
          setAuthenticated(false);
        });
      }
    };

    const handleAuthLogout = () => {
      if (isMounted) {
        setAuthenticated(false);
      }
    };

    // Регистрируем обработчики событий
    keycloak.onAuthSuccess = handleAuthSuccess;
    keycloak.onAuthError = handleAuthError;
    keycloak.onTokenExpired = handleTokenExpired;
    keycloak.onAuthLogout = handleAuthLogout;

    // Cleanup при размонтировании
    return () => {
      isMounted = false;
      keycloak.onAuthSuccess = null;
      keycloak.onAuthError = null;
      keycloak.onTokenExpired = null;
      keycloak.onAuthLogout = null;
    };
  }, [onAuthenticated, onError]);

  // Метод входа
  const login = useCallback((options?: LoginOptions) => {
    keycloak.login(options).catch((error) => {
      console.error('[AuthProvider] Ошибка входа:', error);
      if (onError) {
        onError(error instanceof Error ? error : new Error('Login failed'));
      }
    });
  }, [onError]);

  // Метод выхода
  const logout = useCallback((options?: LogoutOptions, redirectUri?: string) => {
    const logoutOptions: LogoutOptions = {
      ...options,
      redirectUri: redirectUri || window.location.origin,
    };
    keycloak.logout(logoutOptions).catch((error) => {
      console.error('[AuthProvider] Ошибка выхода:', error);
    });
  }, []);

  // Получение актуального токена (с проверкой и обновлением при необходимости)
  const getToken = useCallback(async (): Promise<string | undefined> => {
    if (!keycloak.authenticated) {
      return undefined;
    }

    try {
      // Проверяем, действителен ли токен ещё минимум 30 секунд
      const valid = await keycloak.updateToken(30);
      
      if (valid === false) {
        // Токен был обновлён
        console.log('[AuthProvider] Токен обновлён');
      }
      
      return keycloak.token;
    } catch (error) {
      console.error('[AuthProvider] Ошибка получения токена:', error);
      // Если не удалось обновить токен, перенаправляем на логин
      keycloak.login();
      return undefined;
    }
  }, []);

  // Принудительное обновление токена
  const refreshToken = useCallback(async (): Promise<boolean> => {
    try {
      return await keycloak.updateToken(0);
    } catch (error) {
      console.error('[AuthProvider] Ошибка обновления токена:', error);
      return false;
    }
  }, []);

  // Получаем данные пользователя из декодированного токена
  const user = instance?.tokenParsed ?? null;

  const contextValue: AuthContextType = {
    keycloak: instance,
    authenticated,
    initialized,
    login,
    logout,
    getToken,
    refreshToken,
    user,
  };

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
};

/**
 * Хук для доступа к контексту авторизации
 * @returns AuthContextType - объект с методами и состоянием авторизации
 * @throws Error если используется вне AuthProvider
 */
export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  
  if (!context) {
    throw new Error('useAuth должен использоваться внутри AuthProvider');
  }
  
  return context;
};

// Хук для проверки авторизации (удобно для защиты роутов)
export const useRequireAuth = (redirectUrl: string = '/login') => {
  const { authenticated, initialized, login } = useAuth();

  useEffect(() => {
    if (initialized && !authenticated) {
      login({ redirectUri: window.location.origin + redirectUrl });
    }
  }, [initialized, authenticated, login, redirectUrl]);

  return { authenticated, initialized };
};

// Типизация для экспорта
export type { AuthContextType, AuthProviderProps };
