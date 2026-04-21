import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import authProvider, { KeycloakConfig } from '../auth/AuthProvider';

interface AuthContextType {
  isAuthenticated: boolean;
  isLoading: boolean;
  token: string | undefined;
  userName: string;
  email: string;
  login: () => Promise<void>;
  logout: () => void;
  refreshToken: () => Promise<boolean>;
}

const AuthContext = createContext<AuthContextType | null>(null);

interface KeycloakProviderProps {
  children: ReactNode;
  config: KeycloakConfig;
  onInitialized?: () => void;
  onError?: (error: Error) => void;
}

/**
 * React провайдер для интеграции Keycloak с приложением
 * Обеспечивает контекст авторизации для всех компонентов
 */
export const KeycloakProvider: React.FC<KeycloakProviderProps> = ({
  children,
  config,
  onInitialized,
  onError,
}) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [token, setToken] = useState<string | undefined>(undefined);
  const [userName, setUserName] = useState('');
  const [email, setEmail] = useState('');

  useEffect(() => {
    const initializeKeycloak = async () => {
      try {
        const keycloak = await authProvider.initialize(config);
        
        setIsAuthenticated(keycloak.authenticated || false);
        setToken(authProvider.getToken());
        setUserName(authProvider.getUserName());
        setEmail(authProvider.getEmail());
        
        // Подписываемся на события обновления токена
        keycloak.onTokenExpired = async () => {
          console.log('Token expired, refreshing...');
          try {
            const refreshed = await authProvider.refreshToken();
            if (refreshed) {
              setToken(authProvider.getToken());
            }
          } catch (error) {
            console.error('Failed to refresh token:', error);
          }
        };

        keycloak.onAuthSuccess = () => {
          setIsAuthenticated(true);
          setToken(authProvider.getToken());
          setUserName(authProvider.getUserName());
          setEmail(authProvider.getEmail());
        };

        keycloak.onAuthError = () => {
          setIsAuthenticated(false);
          setToken(undefined);
        };

        keycloak.onAuthLogout = () => {
          setIsAuthenticated(false);
          setToken(undefined);
          setUserName('');
          setEmail('');
        };

        setIsLoading(false);
        onInitialized?.();
      } catch (error) {
        console.error('Failed to initialize Keycloak:', error);
        setIsLoading(false);
        onError?.(error as Error);
      }
    };

    initializeKeycloak();
  }, [config, onInitialized, onError]);

  const login = async (): Promise<void> => {
    await authProvider.login();
  };

  const logout = (): void => {
    authProvider.logout();
    setIsAuthenticated(false);
    setToken(undefined);
    setUserName('');
    setEmail('');
  };

  const refreshTokenFunc = async (): Promise<boolean> => {
    const refreshed = await authProvider.refreshToken();
    if (refreshed) {
      setToken(authProvider.getToken());
    }
    return refreshed;
  };

  const value: AuthContextType = {
    isAuthenticated,
    isLoading,
    token,
    userName,
    email,
    login,
    logout,
    refreshToken: refreshTokenFunc,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

/**
 * Хук для использования контекста авторизации
 */
export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  
  if (!context) {
    throw new Error('useAuth must be used within a KeycloakProvider');
  }
  
  return context;
};

/**
 * HOC для защиты компонентов, требующих авторизации
 */
export const withAuth = <P extends object>(
  WrappedComponent: React.ComponentType<P>,
  redirectOnUnauthenticated: boolean = true
) => {
  return function WithAuthComponent(props: P) {
    const { isAuthenticated, isLoading, login } = useAuth();

    useEffect(() => {
      if (!isLoading && !isAuthenticated && redirectOnUnauthenticated) {
        login();
      }
    }, [isLoading, isAuthenticated, login]);

    if (isLoading) {
      return <div>Loading...</div>;
    }

    if (!isAuthenticated && redirectOnUnauthenticated) {
      return null;
    }

    return <WrappedComponent {...props} />;
  };
};

export default KeycloakProvider;
