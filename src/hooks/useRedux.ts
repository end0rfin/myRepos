import { TypedUseSelectorHook, useDispatch, useSelector } from 'react-redux';
import type { AppDispatch, RootState } from '../store/store';

/**
 * Типизированные хуки для работы с Redux store
 * 
 * Использование:
 * - useAppDispatch вместо useDispatch для типизации dispatch
 * - useAppSelector вместо useSelector для типизации состояния
 */

// Хук для получения dispatch с правильной типизацией
export const useAppDispatch = (): AppDispatch => useDispatch<AppDispatch>();

// Хук для получения состояния с правильной типизацией
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector;
