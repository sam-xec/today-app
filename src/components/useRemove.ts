import { useData } from '../db/dataContext.ts';
import type { Item } from '../db/store.ts';
import { useToast } from './toastContext.ts';

/** Deletes one thing, with a message that can bring it back. */
export function useRemove() {
  const { change } = useData();
  const toast = useToast();
  return async <Name extends 'shifts' | 'lectures' | 'tasks'>(name: Name, item: Item<Name>, message: string) => {
    if (!(await change(name, [], [item.id]))) return;
    toast(message, { label: 'Undo', run: () => void change(name, [item]) });
  };
}
