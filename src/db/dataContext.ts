import { createContext, use } from 'react';
import type { AppData, Settings } from '../domain/types.ts';
import type { Item, ListName } from './store.ts';

export interface DataActions {
  /** Saves and removes items in one list. */
  change: <Name extends ListName>(name: Name, save: Item<Name>[], removeKeys?: string[]) => Promise<void>;
  saveSettings: (settings: Settings) => Promise<void>;
  /** Swaps everything for other data, such as a backup. All or nothing. */
  replaceAll: (data: AppData) => Promise<void>;
}

export const DataContext = createContext<(DataActions & { data: AppData }) | null>(null);

export function useData() {
  const value = use(DataContext);
  if (!value) throw new Error('useData must be used inside DataProvider');
  return value;
}
