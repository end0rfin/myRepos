# Keycloak + React 18+ + RTK Query Integration

Production-ready интеграция Keycloak в React-приложение с использованием Redux Toolkit и RTK Query.

## 📁 Структура проекта

```
src/
├── services/
│   ├── keycloak.ts           # Инициализация Keycloak instance
│   ├── authBaseQuery.ts      # Кастомный baseQuery для RTK Query
│   └── api.ts                # RTK Query API slice
├── hooks/
│   ├── useAuth.ts            # Хук для работы с авторизацией (в AuthProvider)
│   └── useRedux.ts           # Типизированные хуки Redux
├── store/
│   └── store.ts              # Redux store конфигурация
├── components/
│   ├── AuthProvider.tsx      # React Context + Provider для авторизации
│   ├── Dashboard.tsx         # Пример защищённого компонента
│   └── ProtectedRoute.tsx    # Компонент для защиты роутов
├── types/
│   └── auth.ts               # TypeScript типы для авторизации
├── utils/
│   └── tokenUtils.ts         # Utility функции для работы с токеном
├── AppProviders.tsx          # Корневой провайдер приложения
└── main.tsx                  # Точка входа приложения
```

## 🔧 Установка

```bash
# Установка зависимостей
npm install

# Копирование .env.example в .env и настройка параметров
cp .env.example .env

# Запуск dev-сервера
npm run dev

# Сборка для production
npm run build
```

## ⚙️ Настройка Keycloak

### 1. Создание Realm
1. Войдите в админ-панель Keycloak
2. Создайте новый Realm или используйте существующий

### 2. Создание Client
1. В разделе **Clients** создайте новый клиент
2. **Client ID**: `your-client-id`
3. **Client Protocol**: `openid-connect`
4. **Access Type**: `public` (для SPA)
5. **Standard Flow Enabled**: `ON`
6. **Direct Access Grants Enabled**: `OFF` (не рекомендуется для SPA)

### 3. Настройка Client Settings
```
Valid Redirect URIs:
  - http://localhost:3000/*
  - https://your-domain.com/*

Web Origins:
  - http://localhost:3000
  - https://your-domain.com

Root URL: https://your-domain.com

Home URL: https://your-domain.com
```

### 4. Включение PKCE (рекомендуется)
В современных версиях Keycloak PKCE включается автоматически для public клиентов.
Убедитесь, что в `keycloak.ts` указано:
```typescript
pkceMethod: 'S256'
```

### 5. Настройка Roles
1. В разделе **Realm Roles** или **Client Roles** создайте необходимые роли
2. Назначьте роли пользователям в разделе **Users**

## 🔐 Безопасность

### Что реализовано:
✅ Токен хранится только в памяти Keycloak instance (не в localStorage/sessionStorage)  
✅ Автоматическое обновление токена до истечения срока действия  
✅ PKCE (Proof Key for Code Exchange) для защиты от CSRF  
✅ Обработка 401 ошибок с retry после refresh токена  
✅ Корректный logout с очисткой сессии Keycloak  

### Дополнительные рекомендации:
- Используйте HTTPS в production
- Настройте CORS на бэкенде для вашего домена
- Регулярно обновляйте зависимости
- Не логируйте токены в production

## 💡 Использование

### Базовый пример в компоненте

```tsx
import { useAuth } from './components/AuthProvider';
import { api } from './services/api';

const MyComponent = () => {
  const { authenticated, user, logout } = useAuth();
  
  // Использование RTK Query с автоматической авторизацией
  const { data, isLoading, error } = api.useGetDataQuery();
  
  if (!authenticated) return <div>Not authenticated</div>;
  if (isLoading) return <div>Loading...</div>;
  
  return (
    <div>
      <h1>Welcome, {user?.name}!</h1>
      <pre>{JSON.stringify(data, null, 2)}</pre>
      <button onClick={() => logout()}>Logout</button>
    </div>
  );
};
```

### Защита роутов

```tsx
import { ProtectedRoute } from './components/ProtectedRoute';

<Routes>
  <Route path="/login" element={<LoginPage />} />
  <Route
    path="/dashboard"
    element={
      <ProtectedRoute>
        <Dashboard />
      </ProtectedRoute>
    }
  />
</Routes>
```

### Проверка ролей

```tsx
import { useAuth } from './components/AuthProvider';
import { hasRole, hasAllRoles } from './utils/tokenUtils';

const AdminPanel = () => {
  const { user } = useAuth();
  
  if (!hasRole(user, 'admin')) {
    return <div>Access denied</div>;
  }
  
  return <div>Admin Panel</div>;
};
```

## 🛠️ API Endpoints (пример)

Откройте `src/services/api.ts` и раскомментируйте примеры эндпоинтов:

```typescript
export const extendedApi = api.injectEndpoints({
  endpoints: (build) => ({
    getUserProfile: build.query<UserProfile, void>({
      query: () => '/users/profile',
      providesTags: ['User'],
    }),
    // ... другие эндпоинты
  }),
});
```

## 📋 Changelog

### v1.0.0
- ✅ Инициализация Keycloak с типизацией
- ✅ React Context Provider для авторизации
- ✅ Кастомный baseQuery для RTK Query
- ✅ Автоматическая подстановка JWT токена
- ✅ Обработка 401 с retry logic
- ✅ Предиктивное обновление токена
- ✅ Строгая TypeScript типизация
- ✅ Utility функции для работы с ролями

## 📄 License

MIT
