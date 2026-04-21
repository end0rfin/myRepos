import authProvider from '../auth/AuthProvider';

// Тип для базовых параметров запроса
interface FetchBaseQueryArgs {
  url: string;
  method?: string;
  body?: any;
  params?: Record<string, any>;
  headers?: Record<string, string>;
}

// Тип для ответа
interface FetchBaseQueryResult {
  data?: any;
  error?: {
    status: number;
    data: any;
  };
  meta?: {
    request: Request;
    response?: Response;
  };
}

// Конфигурация базового URL API
export interface ApiConfig {
  baseUrl: string;
}

/**
 * Кастомная функция baseQuery для RTK Query с интеграцией Keycloak
 * Автоматически добавляет токен и обрабатывает 401 ошибки
 */
export const createBaseQuery = (config: ApiConfig) => {
  return async function baseQuery(
    args: string | FetchBaseQueryArgs,
    api: any,
    extraOptions: any
  ): Promise<FetchBaseQueryResult> {
    // Нормализуем аргументы
    const queryArgs: FetchBaseQueryArgs = typeof args === 'string' 
      ? { url: args } 
      : args;

    let url = queryArgs.url.startsWith('http') 
      ? queryArgs.url 
      : `${config.baseUrl}${queryArgs.url}`;

    // Добавляем query параметры если есть
    if (queryArgs.params) {
      const searchParams = new URLSearchParams();
      Object.entries(queryArgs.params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          searchParams.append(key, String(value));
        }
      });
      const queryString = searchParams.toString();
      url += url.includes('?') ? `&${queryString}` : `?${queryString}`;
    }

    // Функция для выполнения запроса
    const executeRequest = async (): Promise<FetchBaseQueryResult> => {
      // Получаем текущий токен
      const token = authProvider.getToken();
      
      if (!token) {
        // Если токена нет, пробуем получить его
        try {
          await authProvider.refreshToken();
        } catch (error) {
          console.error('Failed to get token:', error);
        }
      }

      const updatedToken = authProvider.getToken();

      // Формируем заголовки
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        ...queryArgs.headers,
      };

      // Добавляем Authorization заголовок если есть токен
      if (updatedToken) {
        headers['Authorization'] = `Bearer ${updatedToken}`;
      }

      // Формируем опции запроса
      const fetchOptions: RequestInit = {
        method: queryArgs.method || 'GET',
        headers,
      };

      // Добавляем body если есть (кроме GET и HEAD запросов)
      if (queryArgs.body && !['GET', 'HEAD'].includes(fetchOptions.method!)) {
        fetchOptions.body = JSON.stringify(queryArgs.body);
      }

      try {
        const response = await fetch(url, fetchOptions);

        // Создаем объект запроса для мета-данных
        const request = new Request(url, fetchOptions);

        // Обрабатываем успешные ответы
        if (response.ok) {
          const contentType = response.headers.get('content-type');
          let data;
          
          if (contentType?.includes('application/json')) {
            data = await response.json();
          } else {
            data = await response.text();
          }

          return {
            data,
            meta: {
              request,
              response,
            },
          };
        }

        // Обрабатываем 401 ошибку - пытаемся обновить токен и повторить запрос
        if (response.status === 401) {
          console.log('Received 401, attempting to refresh token...');
          
          try {
            // Пробуем обновить токен через Keycloak
            const refreshed = await authProvider.refreshToken();
            
            if (refreshed || authProvider.getToken()) {
              console.log('Token refreshed, retrying request...');
              
              // Повторяем запрос с новым токеном
              const newToken = authProvider.getToken();
              
              if (newToken) {
                headers['Authorization'] = `Bearer ${newToken}`;
                
                const retryResponse = await fetch(url, {
                  ...fetchOptions,
                  headers,
                });

                const retryRequest = new Request(url, {
                  ...fetchOptions,
                  headers,
                });

                if (retryResponse.ok) {
                  const contentType = retryResponse.headers.get('content-type');
                  let retryData;
                  
                  if (contentType?.includes('application/json')) {
                    retryData = await retryResponse.json();
                  } else {
                    retryData = await retryResponse.text();
                  }

                  return {
                    data: retryData,
                    meta: {
                      request: retryRequest,
                      response: retryResponse,
                    },
                  };
                }

                // Если повторный запрос тоже вернул 401
                if (retryResponse.status === 401) {
                  console.error('Retry failed with 401, user may need to re-authenticate');
                  // Можно вызвать логин при необходимости
                  // await authProvider.login();
                }

                // Возвращаем ошибку от повторного запроса
                let errorData;
                const retryContentType = retryResponse.headers.get('content-type');
                
                if (retryContentType?.includes('application/json')) {
                  errorData = await retryResponse.json();
                } else {
                  errorData = await retryResponse.text();
                }

                return {
                  error: {
                    status: retryResponse.status,
                    data: errorData,
                  },
                  meta: {
                    request: retryRequest,
                    response: retryResponse,
                  },
                };
              }
            }
          } catch (refreshError) {
            console.error('Token refresh failed:', refreshError);
          }

          // Если не удалось обновить токен, возвращаем ошибку
          let errorData;
          const contentType = response.headers.get('content-type');
          
          if (contentType?.includes('application/json')) {
            errorData = await response.json();
          } else {
            errorData = await response.text();
          }

          return {
            error: {
              status: response.status,
              data: errorData,
            },
            meta: {
              request,
              response,
            },
          };
        }

        // Обрабатываем другие ошибки
        let errorData;
        const contentType = response.headers.get('content-type');
        
        if (contentType?.includes('application/json')) {
          errorData = await response.json();
        } else {
          errorData = await response.text();
        }

        return {
          error: {
            status: response.status,
            data: errorData,
          },
          meta: {
            request,
            response,
          },
        };
      } catch (error) {
        // Сетевые ошибки
        return {
          error: {
            status: 0,
            data: error instanceof Error ? error.message : 'Network error',
          },
        };
      }
    };

    return executeRequest();
  };
};

export default createBaseQuery;
