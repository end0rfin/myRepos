import { KeycloakTokenParsed } from '../types/auth';

/**
 * Utility функции для работы с токеном и ролями пользователя Keycloak
 */

/**
 * Получить все роли пользователя (realm + client roles)
 */
export const getUserRoles = (token?: KeycloakTokenParsed | null): string[] => {
  if (!token) return [];

  const roles = new Set<string>();

  // Realm roles
  if (token.realm_access?.roles) {
    token.realm_access.roles.forEach((role) => roles.add(role));
  }

  // Client roles (из всех клиентов)
  if (token.resource_access) {
    Object.values(token.resource_access).forEach((client) => {
      if (client.roles) {
        client.roles.forEach((role) => roles.add(role));
      }
    });
  }

  return Array.from(roles);
};

/**
 * Проверить наличие конкретной роли
 */
export const hasRole = (token: KeycloakTokenParsed | null, role: string): boolean => {
  if (!token) return false;
  
  const roles = getUserRoles(token);
  return roles.includes(role);
};

/**
 * Проверить наличие хотя бы одной из указанных ролей
 */
export const hasAnyRole = (token: KeycloakTokenParsed | null, roles: string[]): boolean => {
  if (!token || roles.length === 0) return false;
  
  const userRoles = getUserRoles(token);
  return roles.some((role) => userRoles.includes(role));
};

/**
 * Проверить наличие всех указанных ролей
 */
export const hasAllRoles = (token: KeycloakTokenParsed | null, roles: string[]): boolean => {
  if (!token || roles.length === 0) return false;
  
  const userRoles = getUserRoles(token);
  return roles.every((role) => userRoles.includes(role));
};

/**
 * Получить имя пользователя (приоритет: name > preferred_username > email)
 */
export const getUserName = (token?: KeycloakTokenParsed | null): string => {
  if (!token) return 'Гость';
  
  return token.name 
    || token.preferred_username 
    || token.email 
    || 'Гость';
};

/**
 * Получить email пользователя
 */
export const getUserEmail = (token?: KeycloakTokenParsed | null): string => {
  return token?.email || '';
};

/**
 * Проверить, истёк ли токен
 */
export const isTokenExpired = (token?: KeycloakTokenParsed | null): boolean => {
  if (!token?.exp) return true;
  
  const now = Math.floor(Date.now() / 1000);
  return token.exp < now;
};

/**
 * Получить время до истечения токена в секундах
 */
export const getTokenTimeToExpiry = (token?: KeycloakTokenParsed | null): number => {
  if (!token?.exp) return 0;
  
  const now = Math.floor(Date.now() / 1000);
  return Math.max(0, token.exp - now);
};

/**
 * Проверить, что токен действителен ещё как минимум указанное количество секунд
 */
export const isTokenValidFor = (token: KeycloakTokenParsed | null | undefined, minValiditySeconds: number): boolean => {
  if (!token?.exp) return false;
  
  const timeToExpiry = getTokenTimeToExpiry(token);
  return timeToExpiry >= minValiditySeconds;
};

/**
 * Создать объект для проверки ролей (удобно для использования в компонентах)
 */
export const createRoleChecker = (token: KeycloakTokenParsed | null) => ({
  hasRole: (role: string) => hasRole(token, role),
  hasAnyRole: (roles: string[]) => hasAnyRole(token, roles),
  hasAllRoles: (roles: string[]) => hasAllRoles(token, roles),
});
