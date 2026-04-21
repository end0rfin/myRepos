# Keycloak + RTK Query Integration

Этот проект предоставляет готовое решение для интеграции авторизации через Keycloak с использованием RTK Query для API запросов.

## Структура проекта

```
src/
├── auth/
│   ├── AuthProvider.ts          # Основной провайдер авторизации Keycloak
│   └── KeycloakProvider.tsx     # React контекст для авторизации
├── api/
│   ├── baseQuery.ts             # Кастомная baseQuery для RTK Query с авторизацией
│   ├── api.ts                   # Базовый API сервис
│   └── exampleApi.ts            # Пример использования API сервиса
├── store/
│   └── store.ts                 # Конфигурация Redux store
└── index.ts                     # Точки экспорта
public/
└── silent-check-sso.html        # Файл для silent SSO проверки
```

## Установка

```bash
npm install keycloak-js @reduxjs/toolkit react-redux
```

## Настройка

### 1. Инициализация приложения

```tsx
import React from 'react';
import { Provider } from 'react-redux';
import { setupStore } from './store/store';
import { KeycloakProvider } from './auth/KeycloakProvider';

const store = setupStore();

const keycloakConfig = {
  url: 'https://your-keycloak-server.com',
  realm: 'your-realm',
  clientId: 'your-client-id',
};

function App() {
  return (
    <Provider store={store}>
      <KeycloakProvider config={keycloakConfig}>
        {/* Ваши компоненты */}
      </KeycloakProvider>
    </Provider>
  );
}
```

### 2. Использование в компонентах

```tsx
import { useAuth } from './auth/KeycloakProvider';
import { useGetUsersQuery, useCreateUserMutation } from './api/exampleApi';

function UserList() {
  const { isAuthenticated, userName, logout } = useAuth();
  const { data: users, isLoading, error } = useGetUsersQuery();
  const [createUser] = useCreateUserMutation();

  if (!isAuthenticated) {
    return <div>Please login</div>;
  }

  if (isLoading) return <div>Loading...</div>;
  if (error) return <div>Error loading users</div>;

  return (
    <div>
      <h1>Welcome, {userName}!</h1>
      <button onClick={logout}>Logout</button>
      
      <ul>
        {users?.map(user => (
          <li key={user.id}>{user.name}</li>
        ))}
      </ul>
    </div>
  );
}
```

### 3. Защита компонентов

```tsx
import { withAuth } from './auth/KeycloakProvider';

function ProtectedComponent() {
  return <div>This is protected content</div>;
}

// Оберните компонент для защиты
export default withAuth(ProtectedComponent);
```

## Основные возможности

### AuthProvider

- **initialize(config)** - Инициализация Keycloak с конфигурацией
- **login()** - Перенаправление на страницу входа Keycloak
- **logout()** - Выход из системы
- **getToken()** - Получение текущего токена
- **refreshToken()** - Обновление токена (использует updateToken, не refresh token)
- **isAuthenticated()** - Проверка статуса авторизации
- **getUserName()** - Получение имени пользователя
- **getEmail()** - Получение email пользователя

### baseQuery для RTK Query

Автоматически:
- Добавляет Bearer токен к каждому запросу
- Обрабатывает 401 ошибки
- Обновляет токен при необходимости и повторяет запрос
- Не использует refreshToken, только updateToken через Keycloak JS

### Автоматическое обновление токена

Токен автоматически обновляется:
- За 30 секунд до истечения срока действия
- При получении 401 ответа от сервера
- При отсутствии токена перед запросом

## Конфигурация API

```ts
import { createBaseQuery } from './api/baseQuery';
import { createApi } from '@reduxjs/toolkit/query/react';

const api = createApi({
  reducerPath: 'api',
  baseQuery: createBaseQuery({
    baseUrl: 'https://your-api-server.com/api',
  }),
  endpoints: (build) => ({
    // ваши эндпоинты
  }),
});
```

## Важные замечания

1. **silent-check-sso.html** должен быть размещен в публичной директории вашего приложения
2. URL для silent-check-sso должен совпадать с origin вашего приложения
3. Для корректной работы необходим настроенный Keycloak сервер с поддержкой OIDC
4. Обновление токена происходит через `updateToken()` метод Keycloak JS, а не через refreshToken

## Лицензия

ISC
