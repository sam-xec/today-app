import { createContext, use } from 'react';
import type { AppData, Settings } from '../domain/types.ts';
import type { Item, ListName } from './store.ts';

export interface DataActions {
  /** Every action shows at once, then saves. It gives true if it was saved, false if not. */
  /** Saves and removes items in one list. */
  change: <Name extends ListName>(name: Name, save: Item<Name>[], removeKeys?: string[]) => Promise<boolean>;
  saveSettings: (settings: Settings) => Promise<boolean>;
  /** Swaps everything for other data, such as a backup. All or nothing. */
  replaceAll: (data: AppData) => Promise<boolean>;
  /** The data right now. For undo buttons, which can be tapped after other changes. */
  latest: () => AppData;
}

export const DataContext = createContext<(DataActions & { data: AppData }) | null>(null);

export function useData() {
  const value = use(DataContext);
  if (!value) throw new Error('useData must be used inside DataProvider');
  return value;
}
