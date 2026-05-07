import { configureStore } from '@reduxjs/toolkit';
import { api } from '../services/api';

/**
 * Конфигурация Redux Store с интеграцией RTK Query API
 * 
 * Включает:
 * - Middleware для кэширования и управления состоянием RTK Query
 * - DevTools для отладки в режиме разработки
 */
export const setupStore = () => {
  return configureStore({
    reducer: {
      // Добавляем редюсер RTK Query API
      [api.reducerPath]: api.reducer,
      // Здесь будут другие редюсеры вашего приложения
      // user: userReducer,
      // settings: settingsReducer,
    },
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware({
        // Строгая проверка сериализуемости для devtools
        serializableCheck: {
          // Игнорируем проверки для Keycloak instance и действий RTK Query
          ignoredActions: ['api/executeQuery', 'api/cacheUpdate'],
          ignoredPaths: ['keycloak'],
        },
      }).concat(api.middleware),
    devTools: process.env.NODE_ENV !== 'production',
  });
};

// Тип для store (можно использовать в других модулях)
export type AppStore = ReturnType<typeof setupStore>;

// Тип для dispatch (удобно для типизации thunk и других действий)
export type AppDispatch = AppStore['dispatch'];

// Тип для RootState (удобно для типизации useSelector)
export type RootState = ReturnType<AppStore['getState']>;
