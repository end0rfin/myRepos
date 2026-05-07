# 📋 ИТОГОВАЯ СТРУКТУРА РЕАЛИЗАЦИИ

## 1. 📁 Структура файлов проекта

```
/workspace
├── package.json                    # Зависимости и скрипты
├── tsconfig.json                   # TypeScript конфигурация (strict mode)
├── tsconfig.node.json              # TypeScript для node-файлов
├── vite.config.ts                  # Vite сборщик
├── index.html                      # HTML шаблон
├── .env.example                    # Пример environment variables
├── README.md                       # Основная документация
├── SECURITY_CHECKLIST.md           # Чек-лист безопасности
├── STRUCTURE.md                    # Структура проекта
│
├── public/
│   └── silent-check-sso.html       # Silent SSO check для Keycloak
│
└── src/
    ├── main.tsx                    # Точка входа приложения
    ├── AppProviders.tsx            # Корневой провайдер (Redux + Auth)
    │
    ├── services/
    │   ├── keycloak.ts             # Инициализация Keycloak instance
    │   ├── authBaseQuery.ts        # Кастомный baseQuery для RTK Query
    │   └── api.ts                  # RTK Query API slice
    │
    ├── components/
    │   ├── AuthProvider.tsx        # React Context + Provider для авторизации
    │   ├── Dashboard.tsx           # Пример защищённого компонента
    │   └── ProtectedRoute.tsx      # Компонент для защиты роутов
    │
    ├── hooks/
    │   └── useRedux.ts             # Типизированные хуки Redux
    │
    ├── store/
    │   └── store.ts                # Redux store конфигурация
    │
    ├── types/
    │   └── auth.ts                 # TypeScript типы для авторизации
    │
    └── utils/
        └── tokenUtils.ts           # Utility функции для работы с токеном
```

---

## 2. 🔧 Полный код модулей

### `src/services/keycloak.ts`
**Назначение:** Инициализация Keycloak instance, настройка обработчиков событий

**Ключевые особенности:**
- Конфигурация через `KeycloakConfig`
- Опции инициализации с `pkceMethod: 'S256'`
- Обработчики: `onAuthSuccess`, `onAuthError`, `onTokenExpired`, `onAuthLogout`
- Типизированная функция `initKeycloak()`

**Основные методы:**
```typescript
await initKeycloak()           // Инициализация
keycloak.login(options)        // Вход
keycloak.logout(options)       // Выход
keycloak.updateToken(minValid) // Обновление токена
```

---

### `src/components/AuthProvider.tsx`
**Назначение:** React Context Provider для управления состоянием авторизации

**Ключевые особенности:**
- Хранит состояние: `initialized`, `authenticated`, `user`
- Предоставляет методы: `login`, `logout`, `getToken`, `refreshToken`
- Автоматическая подписка на события Keycloak с cleanup
- Хук `useAuth()` для доступа к контексту
- Хук `useRequireAuth()` для защиты роутов

**Использование:**
```tsx
const { authenticated, user, login, logout, getToken } = useAuth();
```

---

### `src/services/authBaseQuery.ts`
**Назначение:** Кастомный baseQuery для RTK Query с автоматической авторизацией

**Ключевые особенности:**
- Динамическая подстановка JWT токена перед каждым запросом
- Предиктивное обновление токена через `updateToken(30)`
- Обработка 401 с retry после refresh токена
- Перенаправление на логин при невозможности обновить токен
- Токен хранится только в памяти Keycloak

**Логика работы:**
1. Проверка аутентификации пользователя
2. Вызов `keycloak.updateToken(30)` для получения актуального токена
3. Установка заголовка `Authorization: Bearer <token>`
4. Выполнение запроса
5. При 401: принудительное обновление токена и повтор запроса
6. При ошибке обновления: редирект на логин

---

### `src/services/api.ts`
**Назначение:** RTK Query API slice с интеграцией авторизации

**Ключевые особенности:**
- Использует `createAuthBaseQuery()` вместо стандартного `fetchBaseQuery`
- Настроенные `tagTypes` для инвалидации кэша
- Примеры эндпоинтов закомментированы для расширения

**Расширение API:**
```typescript
export const extendedApi = api.injectEndpoints({
  endpoints: (build) => ({
    getUserProfile: build.query<UserProfile, void>({
      query: () => '/users/profile',
      providesTags: ['User'],
    }),
  }),
});
```

---

### `src/AppProviders.tsx`
**Назначение:** Корневой провайдер приложения

**Оборачивает:**
1. Redux Provider (с настроенным store)
2. AuthProvider (с callback'ами onAuthenticated/onError)

**Использование в main.tsx:**
```tsx
root.render(
  <React.StrictMode>
    <AppProviders>
      <Dashboard />
    </AppProviders>
  </React.StrictMode>
);
```

---

## 3. 💡 Пример использования в компоненте

### Базовый компонент с авторизацией и RTK Query

```tsx
import React from 'react';
import { useAuth, useRequireAuth } from './components/AuthProvider';
import { api } from './services/api';

const Dashboard: React.FC = () => {
  // Защита роута - перенаправит на логин если не аутентифицирован
  const { authenticated, initialized } = useRequireAuth('/login');
  
  // Доступ к методам авторизации
  const { logout, user, getToken } = useAuth();
  
  // RTK Query запрос с автоматической подстановкой токена
  const { data, isLoading, error } = api.useGetUserProfileQuery();

  if (!initialized) return <div>Загрузка...</div>;
  if (!authenticated) return <div>Перенаправление...</div>;
  if (isLoading) return <div>Загрузка данных...</div>;
  if (error) return <div>Ошибка: {JSON.stringify(error)}</div>;

  return (
    <div>
      <h1>Добро пожаловать, {user?.name}!</h1>
      <p>Email: {user?.email}</p>
      <p>Роли: {user?.realm_access?.roles.join(', ')}</p>
      
      <h2>Профиль</h2>
      <pre>{JSON.stringify(data, null, 2)}</pre>
      
      <button onClick={() => logout()}>Выйти</button>
    </div>
  );
};
```

### Защита роутов с React Router v6+

```tsx
import { Routes, Route, Navigate } from 'react-router-dom';
import { ProtectedRoute } from './components/ProtectedRoute';

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute fallback={<div>Загрузка...</div>}>
            <Dashboard />
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
```

### Проверка ролей

```tsx
import { useAuth } from './components/AuthProvider';
import { hasRole, hasAllRoles } from './utils/tokenUtils';

const AdminPanel = () => {
  const { user } = useAuth();
  
  if (!hasRole(user, 'admin')) {
    return <div>Доступ запрещён</div>;
  }
  
  return <div>Панель администратора</div>;
};
```

---

## 4. 🛡️ Чек-лист лучших практик

### Безопасность (реализовано):
| ✅ | Практика | Реализация |
|----|----------|------------|
| ✅ | Токен не хранится в localStorage | Только в памяти Keycloak instance |
| ✅ | PKCE защита | `pkceMethod: 'S256'` в keycloak.ts |
| ✅ | Предиктивное обновление | `updateToken(30)` перед каждым запросом |
| ✅ | Обработка 401 с retry | В authBaseQuery.ts |
| ✅ | Корректный logout | `keycloak.logout()` с очисткой сессии |
| ✅ | Strict TypeScript | Все типы определены |
| ✅ | Cleanup событий | В useEffect return AuthProvider |

### Производительность (реализовано):
| ✅ | Практика | Реализация |
|----|----------|------------|
| ✅ | Мемоизация | useCallback для всех методов |
| ✅ | Оптимизированный baseQuery | Обновление только при необходимости |
| ✅ | RTK Query кэширование | tagTypes для инвалидации |
| ✅ | Lazy инициализация | Один раз при старте приложения |

### Требует настройки (Keycloak):
```
□ Valid Redirect URIs: http://localhost:3000/*, https://your-domain.com/*
□ Web Origins: http://localhost:3000, https://your-domain.com
□ Access Token Lifespan: 5-15 минут
□ Client Session Idle: 30 минут
□ PKCE Method: S256 (включено по умолчанию)
```

### Требует настройки (Backend):
```
□ CORS для фронтенд-домена
□ Валидация JWT (iss, aud, exp claims)
□ Rate limiting
□ HTTPS для всех endpoints
```

---

## 🚀 Быстрый старт

```bash
# 1. Установка зависимостей
npm install

# 2. Настройка переменных окружения
cp .env.example .env
# Отредактируйте .env с вашими значениями Keycloak

# 3. Запуск dev-сервера
npm run dev

# 4. Сборка для production
npm run build
```

## 📦 Зависимости

```json
{
  "@reduxjs/toolkit": "^2.0.1",
  "keycloak-js": "^24.0.0",
  "react": "^18.2.0",
  "react-dom": "^18.2.0",
  "react-redux": "^9.0.4",
  "typescript": "^5.3.3"
}
```

---

## 📞 Поддержка

Все файлы готовы к копированию и использованию в реальном проекте.
Для начала работы замените placeholder значения в `src/services/keycloak.ts`:

```typescript
const keycloakConfig: KeycloakConfig = {
  url: 'https://your-keycloak-server.com',  // ← Ваш сервер
  realm: 'your-realm-name',                  // ← Ваш realm
  clientId: 'your-client-id',                // ← Ваш client ID
};
```

И настройте API endpoint в `src/services/authBaseQuery.ts`:

```typescript
const API_BASE_URL = 'https://your-api-server.com/api'; // ← Ваш API
```
