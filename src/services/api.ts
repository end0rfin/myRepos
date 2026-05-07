import { createApi } from '@reduxjs/toolkit/query/react';
import { createAuthBaseQuery } from './authBaseQuery';

// Базовый URL API - замените на ваш бэкенд
const API_BASE_URL = 'https://your-api-server.com/api';

/**
 * RTK Query API с интеграцией Keycloak авторизации
 * 
 * Использует кастомный baseQuery для автоматической подстановки JWT-токена
 * и обработки 401 ошибок с повторной попыткой после refresh токена
 */
export const api = createApi({
  reducerPath: 'api',
  // Используем кастомный baseQuery с авторизацией
  baseQuery: createAuthBaseQuery(API_BASE_URL, 30),
  tagTypes: ['User', 'Resource'], // Типы тегов для инвалидации кэша
  endpoints: () => ({}), // Базовые эндпоинты, расширяются в отдельных файлах
});

// Экспорт хуков для использования в компонентах
export const {} = api;

// Пример расширения API с эндпоинтами (раскомментируйте и используйте при необходимости)
/*
export const extendedApi = api.injectEndpoints({
  endpoints: (build) => ({
    // Пример GET запроса
    getUserProfile: build.query<UserProfile, void>({
      query: () => '/users/profile',
      providesTags: ['User'],
    }),
    
    // Пример POST запроса
    updateUserProfile: build.mutation<UserProfile, Partial<UserProfile>>({
      query: (body) => ({
        url: '/users/profile',
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['User'],
    }),
    
    // Пример GET запроса с параметрами
    getResources: build.query<Resource[], { page?: number; limit?: number }>({
      query: ({ page = 1, limit = 10 }) => ({
        url: '/resources',
        params: { page, limit },
      }),
      providesTags: ['Resource'],
    }),
    
    // Пример DELETE запроса
    deleteResource: build.mutation<void, string>({
      query: (id) => ({
        url: `/resources/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Resource'],
    }),
  }),
  overrideExisting: false, // Запрещаем перезапись существующих эндпоинтов
});

// Экспорт хуков из расширенного API
export const {
  useGetUserProfileQuery,
  useUpdateUserProfileMutation,
  useGetResourcesQuery,
  useDeleteResourceMutation,
} = extendedApi;
*/

// Типы для примера (замените на ваши реальные типы)
export interface UserProfile {
  id: string;
  username: string;
  email: string;
  firstName?: string;
  lastName?: string;
  roles?: string[];
}

export interface Resource {
  id: string;
  name: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
}

export default api;
