import { configureStore } from '@reduxjs/toolkit';
import { baseApi } from './api';

export const setupStore = () => {
  return configureStore({
    reducer: {
      // Добавляем редюсер API от RTK Query
      [baseApi.reducerPath]: baseApi.reducer,
      // Здесь будут другие ваши редюсеры
      // user: userReducer,
      // app: appReducer,
    },
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware().concat(baseApi.middleware),
  });
};

export type AppStore = ReturnType<typeof setupStore>;
export type RootState = ReturnType<AppStore['getState']>;
export type AppDispatch = AppStore['dispatch'];
