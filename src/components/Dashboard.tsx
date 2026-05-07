import React, { useEffect } from 'react';
import { useAppSelector } from './hooks/useRedux';
import { useAuth, useRequireAuth } from './components/AuthProvider';
import { api, UserProfile, Resource } from './services/api';

/**
 * Пример компонента с использованием Keycloak авторизации и RTK Query
 * 
 * Демонстрирует:
 * - Защиту роута через useRequireAuth
 * - Получение данных через RTK Query с автоматической подстановкой токена
 * - Отображение состояния загрузки и ошибок
 * - Вывод информации о пользователе из токена
 */
const Dashboard: React.FC = () => {
  // Хук для защиты роута - перенаправит на логин если не аутентифицирован
  const { authenticated, initialized } = useRequireAuth('/login');
  
  // Доступ к методам авторизации
  const { logout, user, getToken, refreshToken } = useAuth();
  
  // Пример использования RTK Query для получения данных
  // (раскомментируйте после добавления эндпоинтов в api.ts)
  /*
  const { 
    data: profile, 
    isLoading: isProfileLoading, 
    error: profileError,
    refetch: refetchProfile 
  } = api.useGetUserProfileQuery();
  
  const { 
    data: resources, 
    isLoading: isResourcesLoading, 
    error: resourcesError 
  } = api.useGetResourcesQuery({ page: 1, limit: 10 });
  */

  // Обработчик выхода
  const handleLogout = () => {
    logout({}, window.location.origin);
  };

  // Обработчик обновления токена
  const handleRefreshToken = async () => {
    try {
      const success = await refreshToken();
      console.log('Токен обновлён:', success);
    } catch (error) {
      console.error('Ошибка обновления токена:', error);
    }
  };

  // Обработчик получения токена
  const handleShowToken = async () => {
    const token = await getToken();
    console.log('Актуальный токен:', token);
    // Внимание: никогда не логируйте токен в production!
  };

  // Показываем загрузку во время инициализации Keycloak
  if (!initialized) {
    return (
      <div style={styles.container}>
        <div style={styles.loading}>Инициализация...</div>
      </div>
    );
  }

  // Показываем загрузку во время проверки авторизации
  if (initialized && !authenticated) {
    return (
      <div style={styles.container}>
        <div style={styles.loading}>Перенаправление на авторизацию...</div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <header style={styles.header}>
        <h1 style={styles.title}>Dashboard</h1>
        <div style={styles.userInfo}>
          {user && (
            <>
              <span style={styles.username}>
                {user.name || user.preferred_username || user.email}
              </span>
              {user.email && (
                <span style={styles.email}>{user.email}</span>
              )}
              {user.roles && (
                <span style={styles.roles}>
                  Роли: {user.roles.join(', ')}
                </span>
              )}
            </>
          )}
        </div>
        <div style={styles.actions}>
          <button onClick={handleRefreshToken} style={styles.button}>
            Обновить токен
          </button>
          <button onClick={handleShowToken} style={styles.button}>
            Показать токен (console)
          </button>
          <button onClick={handleLogout} style={styles.logoutButton}>
            Выйти
          </button>
        </div>
      </header>

      <main style={styles.main}>
        <section style={styles.section}>
          <h2 style={styles.sectionTitle}>Профиль пользователя</h2>
          
          {/* Пример отображения данных из RTK Query */}
          {/*
          {isProfileLoading && <div style={styles.loading}>Загрузка профиля...</div>}
          {profileError && (
            <div style={styles.error}>
              Ошибка загрузки профиля: {(profileError as any).message}
            </div>
          )}
          {profile && (
            <div style={styles.profileCard}>
              <p><strong>ID:</strong> {profile.id}</p>
              <p><strong>Username:</strong> {profile.username}</p>
              <p><strong>Email:</strong> {profile.email}</p>
              <p><strong>Имя:</strong> {profile.firstName || 'Не указано'}</p>
              <p><strong>Фамилия:</strong> {profile.lastName || 'Не указано'}</p>
              <button onClick={refetchProfile} style={styles.button}>
                Обновить
              </button>
            </div>
          )}
          */}
          
          <div style={styles.infoBox}>
            <p>Данные профиля будут загружены через RTK Query</p>
            <p>Смотрите пример в коде компонента (закомментированный блок)</p>
          </div>
        </section>

        <section style={styles.section}>
          <h2 style={styles.sectionTitle}>Ресурсы</h2>
          
          {/* Пример отображения списка ресурсов */}
          {/*
          {isResourcesLoading && <div style={styles.loading}>Загрузка ресурсов...</div>}
          {resourcesError && (
            <div style={styles.error}>
              Ошибка загрузки ресурсов: {(resourcesError as any).message}
            </div>
          )}
          {resources && (
            <ul style={styles.list}>
              {resources.map((resource) => (
                <li key={resource.id} style={styles.listItem}>
                  <strong>{resource.name}</strong>
                  <p>{resource.description}</p>
                  <small>Создан: {new Date(resource.createdAt).toLocaleDateString()}</small>
                </li>
              ))}
            </ul>
          )}
          */}
          
          <div style={styles.infoBox}>
            <p>Список ресурсов будет загружен через RTK Query</p>
            <p>Смотрите пример в коде компонента (закомментированный блок)</p>
          </div>
        </section>
      </main>
    </div>
  );
};

// Стили компонента
const styles: Record<string, React.CSSProperties> = {
  container: {
    minHeight: '100vh',
    backgroundColor: '#f5f5f5',
    padding: '20px',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '30px',
    padding: '20px',
    backgroundColor: '#fff',
    borderRadius: '8px',
    boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
  },
  title: {
    margin: 0,
    fontSize: '24px',
    color: '#333',
  },
  userInfo: {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
  },
  username: {
    fontWeight: 'bold',
    fontSize: '16px',
  },
  email: {
    fontSize: '14px',
    color: '#666',
  },
  roles: {
    fontSize: '12px',
    color: '#999',
  },
  actions: {
    display: 'flex',
    gap: '10px',
  },
  button: {
    padding: '8px 16px',
    backgroundColor: '#007bff',
    color: '#fff',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '14px',
  },
  logoutButton: {
    padding: '8px 16px',
    backgroundColor: '#dc3545',
    color: '#fff',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '14px',
  },
  main: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
    gap: '20px',
  },
  section: {
    padding: '20px',
    backgroundColor: '#fff',
    borderRadius: '8px',
    boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
  },
  sectionTitle: {
    margin: '0 0 20px 0',
    fontSize: '18px',
    color: '#333',
  },
  loading: {
    textAlign: 'center',
    padding: '40px',
    color: '#666',
  },
  error: {
    padding: '10px',
    backgroundColor: '#fee',
    color: '#c00',
    borderRadius: '4px',
    marginBottom: '10px',
  },
  profileCard: {
    padding: '15px',
    backgroundColor: '#f9f9f9',
    borderRadius: '4px',
  },
  list: {
    listStyle: 'none',
    padding: 0,
    margin: 0,
  },
  listItem: {
    padding: '15px',
    borderBottom: '1px solid #eee',
  },
  infoBox: {
    padding: '15px',
    backgroundColor: '#e7f3ff',
    borderRadius: '4px',
    color: '#0066cc',
  },
};

export default Dashboard;
