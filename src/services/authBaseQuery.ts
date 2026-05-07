import { fetchBaseQuery, BaseQueryFn, FetchArgs, FetchBaseQueryError } from '@reduxjs/toolkit/query';
import { keycloak } from '../services/keycloak';

// Тип для мета-данных запроса (можно расширить при необходимости)
interface RequestMeta {
  requestStartTime?: number;
}

// Тип для аргументов baseQuery
type BaseQueryArgs = string | FetchArgs;

/**
 * Кастомный baseQuery для RTK Query с автоматической подстановкой JWT-токена
 * 
 * Особенности:
 * - Динамически получает актуальный токен перед каждым запросом через keycloak.updateToken()
 * - При получении 401 пытается обновить токен и повторяет запрос
 * - Не хранит токен в открытом виде, использует только memory storage Keycloak
 * - Обрабатывает ошибки сети и истечения refresh token
 * 
 * @param minValidity - минимальное время валидности токена в секундах (по умолчанию 30)
 */
export const createAuthBaseQuery = (
  baseUrl: string,
  minValidity: number = 30
): BaseQueryFn<BaseQueryArgs, unknown, FetchBaseQueryError, unknown, RequestMeta> => {
  // Создаём базовый fetchBaseQuery с конфигурацией
  const baseQuery = fetchBaseQuery({
    baseUrl,
    prepareHeaders: (headers, { getState }) => {
      // Заголовок будет установлен динамически в wrapper функции
      return headers;
    },
  });

  // Wrapper функция с логикой авторизации
  return async (args, api, extraOptions) => {
    // Проверяем, аутентифицирован ли пользователь
    if (!keycloak.authenticated) {
      console.warn('[authBaseQuery] Пользователь не аутентифицирован');
      return {
        error: {
          status: 'CUSTOM_ERROR',
          data: 'Not authenticated',
          message: 'Пользователь не аутентифицирован',
        },
      };
    }

    let token: string | undefined;

    try {
      // Получаем актуальный токен с проверкой и обновлением при необходимости
      // updateToken возвращает true, если токен действителен ещё как минимум minValidity секунд
      // или false, если токен был успешно обновлён
      const needRefresh = await keycloak.updateToken(minValidity);
      
      if (needRefresh === false) {
        console.log('[authBaseQuery] Токен был обновлён');
      }
      
      token = keycloak.token;
    } catch (tokenError) {
      console.error('[authBaseQuery] Ошибка обновления токена:', tokenError);
      
      // Если не удалось обновить токен (например, истёк refresh token),
      // перенаправляем пользователя на страницу входа
      keycloak.login();
      
      return {
        error: {
          status: 'CUSTOM_ERROR',
          data: 'Token refresh failed',
          message: 'Не удалось обновить токен доступа',
        },
      };
    }

    // Если токен не получен после всех попыток
    if (!token) {
      console.error('[authBaseQuery] Токен отсутствует после обновления');
      keycloak.login();
      
      return {
        error: {
          status: 'CUSTOM_ERROR',
          data: 'No token available',
          message: 'Токен недоступен',
        },
      };
    }

    // Устанавливаем заголовок Authorization с актуальным токеном
    const authArgs: FetchArgs = typeof args === 'string' 
      ? { url: args, headers: { Authorization: `Bearer ${token}` } }
      : {
          ...args,
          headers: new Headers(args.headers),
        };
    
    // Добавляем заголовок авторизации
    if (authArgs.headers instanceof Headers) {
      authArgs.headers.set('Authorization', `Bearer ${token}`);
    } else if (authArgs.headers && typeof authArgs.headers === 'object') {
      (authArgs.headers as Record<string, string>).Authorization = `Bearer ${token}`;
    } else {
      authArgs.headers = { Authorization: `Bearer ${token}` };
    }

    // Выполняем запрос
    let result = await baseQuery(authArgs, api, extraOptions);

    // Обработка ответа
    if (result.error?.status === 401) {
      console.log('[authBaseQuery] Получен 401, попытка обновления токена...');
      
      try {
        // Пытаемся принудительно обновить токен (minValidity = 0)
        const refreshed = await keycloak.updateToken(0);
        
        if (refreshed !== false && !refreshed) {
          // Токен не был обновлён, но всё ещё действителен
          // Это может означать проблему на сервере, пробуем повторить запрос
          console.log('[authBaseQuery] Токен действителен, повторяем запрос...');
        } else {
          console.log('[authBaseQuery] Токен успешно обновлён, повторяем запрос...');
        }
        
        // Получаем новый токен после обновления
        const newToken = keycloak.token;
        
        if (newToken) {
          // Повторяем запрос с новым токеном
          const retryArgs: FetchArgs = typeof args === 'string'
            ? { url: args, headers: { Authorization: `Bearer ${newToken}` } }
            : {
                ...args,
                headers: new Headers(args.headers),
              };
          
          if (retryArgs.headers instanceof Headers) {
            retryArgs.headers.set('Authorization', `Bearer ${newToken}`);
          } else if (retryArgs.headers && typeof retryArgs.headers === 'object') {
            (retryArgs.headers as Record<string, string>).Authorization = `Bearer ${newToken}`;
          } else {
            retryArgs.headers = { Authorization: `Bearer ${newToken}` };
          }
          
          result = await baseQuery(retryArgs, api, extraOptions);
        }
      } catch (refreshError) {
        console.error('[authBaseQuery] Не удалось обновить токен для повторного запроса:', refreshError);
        
        // Если не удалось обновить токен, перенаправляем на логин
        keycloak.login();
        
        return {
          error: {
            status: 'CUSTOM_ERROR',
            data: 'Token refresh failed on 401',
            message: 'Сессия истекла, требуется повторная авторизация',
          },
        };
      }
    }

    return result;
  };
};

// Экспорт типов для использования в других модулях
export type { RequestMeta };
