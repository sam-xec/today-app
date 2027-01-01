import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useToast } from '../components/toastContext.ts';
import { startReminder } from '../domain/backup.ts';
import type { AppData } from '../domain/types.ts';
import { DataContext, type DataActions } from './dataContext.ts';
import { openTodayDb, type TodayDb } from './open.ts';
import { change, loadAll, replaceAll, saveSettings, withChange } from './store.ts';

const CHANNEL = 'today-changes';

interface Props {
  children: ReactNode;
  loading: ReactNode;
  failed: ReactNode;
}

/**
 * Loads everything once, then hands it to every screen. A change shows at once
 * and is saved straight after. If saving fails, the saved data is loaded again
 * so the screen never shows something that was not kept.
 */
export function DataProvider({ children, loading, failed }: Props) {
  const [db, setDb] = useState<TodayDb | null>(null);
  const [data, setData] = useState<AppData | null>(null);
  const [error, setError] = useState(false);
  const toast = useToast();

  useEffect(() => {
    let opened: TodayDb | undefined;
    let closed = false;
    const channel = new BroadcastChannel(CHANNEL);
    const reload = async () => {
      if (opened) setData(await loadAll(opened));
    };
    const start = async () => {
      opened = await openTodayDb();
      if (closed) return opened.close();
      const { settings } = await loadAll(opened);
      if (settings.remindBackupAt === null) await saveSettings(opened, startReminder(settings, Date.now()));
      await reload();
      setDb(opened);
    };
    start().catch((reason: unknown) => {
      console.error('Could not open saved data', reason);
      setError(true);
    });
    channel.onmessage = () => void reload();
    return () => {
      closed = true;
      channel.close();
      opened?.close();
    };
  }, []);

  const actions = useMemo<DataActions | null>(() => {
    if (!db) return null;
    const finish = async (saving: Promise<void>) => {
      try {
        await saving;
        const channel = new BroadcastChannel(CHANNEL);
        channel.postMessage('changed');
        channel.close();
      } catch (reason) {
        console.error('Could not save', reason);
        toast('That could not be saved. Your device may be out of space.');
        setData(await loadAll(db));
      }
    };
    return {
      change: (name, save, removeKeys) => {
        setData((current) => current && withChange(current, name, save, removeKeys));
        return finish(change(db, name, save, removeKeys));
      },
      saveSettings: (settings) => {
        setData((current) => current && { ...current, settings });
        return finish(saveSettings(db, settings));
      },
      replaceAll: (next) => {
        setData(next);
        return finish(replaceAll(db, next));
      },
    };
  }, [db, toast]);

  if (error) return failed;
  if (!data || !actions) return loading;
  return <DataContext value={{ data, ...actions }}>{children}</DataContext>;
}
