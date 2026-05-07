import { ParsedToken } from 'keycloak-js';

/**
 * Расширенные типы для Keycloak токена с常见ными claim'ами
 */
export interface KeycloakTokenParsed extends ParsedToken {
  // Стандартные OIDC claim'ы
  iss?: string;           // Issuer
  sub?: string;           // Subject (ID пользователя)
  aud?: string | string[]; // Audience
  exp?: number;           // Expiration time
  iat?: number;           // Issued at
  jti?: string;           // JWT ID
  
  // Keycloak-specific claim'ы
  preferred_username?: string;
  name?: string;
  given_name?: string;
  family_name?: string;
  email?: string;
  email_verified?: boolean;
  
  // Роли из Keycloak
  realm_access?: {
    roles: string[];
  };
  resource_access?: {
    [clientId: string]: {
      roles: string[];
    };
  };
  
  // Дополнительные атрибуты пользователя
  groups?: string[];
}

/**
 * Тип для состояния авторизации
 */
export interface AuthState {
  initialized: boolean;
  authenticated: boolean;
  user: KeycloakTokenParsed | null;
  token: string | null;
  error: Error | null;
}

/**
 * Тип для конфигурации Keycloak из environment variables
 */
export interface KeycloakEnvConfig {
  url: string;
  realm: string;
  clientId: string;
}

/**
 * Тип для опций запроса с авторизацией
 */
export interface AuthenticatedRequestOptions extends RequestInit {
  headers?: HeadersInit & {
    Authorization?: string;
  };
}

/**
 * Utility тип для получения ролей пользователя
 */
export type UserRoles = string[];

/**
 * Интерфейс для проверки наличия роли
 */
export interface RoleChecker {
  hasRole: (role: string) => boolean;
  hasAnyRole: (roles: string[]) => boolean;
  hasAllRoles: (roles: string[]) => boolean;
}
