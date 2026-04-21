import { baseApi } from './api';

// Пример интерфейсов для ваших данных
export interface User {
  id: string;
  name: string;
  email: string;
}

export interface Post {
  id: string;
  title: string;
  content: string;
  authorId: string;
}

/**
 * Пример API сервиса с использованием базового API
 * Демонстрирует создание запросов с автоматической авторизацией
 */
export const exampleApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    // GET запрос - получение списка пользователей
    getUsers: build.query<User[], void>({
      query: () => '/users',
      providesTags: ['Users'],
    }),

    // GET запрос с параметрами - получение пользователя по ID
    getUserById: build.query<User, { id: string }>({
      query: ({ id }) => `/users/${id}`,
      providesTags: (result, error, { id }) => [{ type: 'Users', id }],
    }),

    // POST запрос - создание пользователя
    createUser: build.mutation<User, Partial<User>>({
      query: (body) => ({
        url: '/users',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Users'],
    }),

    // PUT запрос - обновление пользователя
    updateUser: build.mutation<User, { id: string; data: Partial<User }>>({
      query: ({ id, data }) => ({
        url: `/users/${id}`,
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: (result, error, { id }) => [{ type: 'Users', id }],
    }),

    // DELETE запрос - удаление пользователя
    deleteUser: build.mutation<void, { id: string }>({
      query: ({ id }) => ({
        url: `/users/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Users'],
    }),

    // GET запрос с query параметрами
    getPosts: build.query<Post[], { page?: number; limit?: number }>({
      query: ({ page = 1, limit = 10 }) => ({
        url: '/posts',
        params: { page, limit },
      }),
      providesTags: ['Posts'],
    }),
  }),
  overrideExisting: false,
});

// Экспортируем хуки для использования в компонентах
export const {
  useGetUsersQuery,
  useGetUserByIdQuery,
  useCreateUserMutation,
  useUpdateUserMutation,
  useDeleteUserMutation,
  useGetPostsQuery,
} = exampleApi;

export default exampleApi;
