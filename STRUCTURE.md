📁 РЕКОМЕНДУЕМАЯ СТРУКТУРА ФАЙЛОВ ПРОЕКТА

```
src/
├── services/
│   ├── keycloak.ts           # Инициализация Keycloak instance
│   ├── authBaseQuery.ts      # Кастомный baseQuery для RTK Query
│   └── api.ts                # RTK Query API slice
├── hooks/
│   └── useAuth.ts            # Хук для работы с авторизацией
├── store/
│   └── store.ts              # Redux store конфигурация
├── components/
│   └── AuthProvider.tsx      # React Context + Provider для авторизации
├── types/
│   └── auth.ts               # TypeScript типы для авторизации
├── App.tsx                   # Корневой компонент с провайдером
└── main.tsx                  # Точка входа приложения
```

```
