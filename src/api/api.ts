import { createApi } from '@reduxjs/toolkit/query/react';
import createBaseQuery from './baseQuery';

// Конфигурация API
const API_CONFIG = {
  baseUrl: 'https://api.example.com', // Замените на ваш URL
};

/**
 * Базовый API сервис с использованием RTK Query и Keycloak
 * Все API сервисы должны наследоваться от этого базового сервиса
 */
export const baseApi = createApi({
  reducerPath: 'api',
  baseQuery: createBaseQuery(API_CONFIG),
  endpoints: () => ({}),
  tagTypes: [],
});

export default baseApi;
