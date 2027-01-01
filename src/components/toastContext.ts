import { createContext, use } from 'react';

export interface ToastAction {
  label: string;
  run: () => void;
}
export type ShowToast = (message: string, action?: ToastAction) => void;

export const ToastContext = createContext<ShowToast>(() => undefined);
export const useToast = () => use(ToastContext);
