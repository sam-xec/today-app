import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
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
  /** Shown if saved data cannot be opened. */
  failed: ReactNode;
  /** Shown if a newer version of the app, in another tab, has taken over the data. */
  updated: ReactNode;
}

/**
 * Loads everything once, then hands it to every screen. A change shows at once
 * and is saved straight after. If saving fails, the saved data is loaded again
 * so the screen never shows something that was not kept.
 */
export function DataProvider({ children, loading, failed, updated }: Props) {
  const [data, setData] = useState<AppData | null>(null);
  const [problem, setProblem] = useState<'failed' | 'updated' | null>(null);
  const db = useRef<TodayDb | null>(null);
  const latest = useRef<AppData | null>(null);
  const toast = useToast();

  const actions = useMemo(() => {
    const show = (next: AppData) => {
      latest.current = next;
      setData(next);
    };
    const reload = async () => {
      if (db.current) show(await loadAll(db.current));
    };
    /** Shows `next`, then saves it. Gives true only if it was really saved. */
    const save = async (next: AppData, write: (open: TodayDb) => Promise<void>) => {
      show(next);
      try {
        await write(db.current!);
      } catch (reason) {
        console.error('Could not save', reason);
        toast('That could not be saved. Your device may be out of space.');
        await reload().catch(() => setProblem('failed'));
        return false;
      }
      const channel = new BroadcastChannel(CHANNEL);
      channel.postMessage('changed');
      channel.close();
      return true;
    };
    const forScreens: DataActions = {
      change: (name, items, removeKeys) =>
        save(withChange(latest.current!, name, items, removeKeys), (open) => change(open, name, items, removeKeys)),
      saveSettings: (settings) =>
        save({ ...latest.current!, settings }, (open) => saveSettings(open, settings)),
      replaceAll: (next) => save(next, (open) => replaceAll(open, next)),
      latest: () => latest.current!,
    };
    return { reload, forScreens };
  }, [toast]);

  useEffect(() => {
    let stopped = false;
    const fail = (reason: unknown) => {
      console.error('Could not open saved data', reason);
      if (!stopped) setProblem('failed');
    };
    const open = async () => {
      const opened = await openTodayDb({
        onClosed: (reason) => {
          if (stopped) return;
          // Phones can drop the connection while the app is in the background, so open it again.
          if (reason === 'lost') open().catch(fail);
          else setProblem('updated');
        },
      });
      if (stopped) return opened.close();
      db.current = opened;
      const { settings } = await loadAll(opened);
      if (settings.remindBackupAt === null) await saveSettings(opened, startReminder(settings, Date.now()));
      await actions.reload();
    };
    open().catch(fail);
    const channel = new BroadcastChannel(CHANNEL);
    channel.onmessage = () => void actions.reload().catch(fail);
    return () => {
      stopped = true;
      channel.close();
      db.current?.close();
      db.current = null;
    };
  }, [actions]);

  if (problem) return problem === 'failed' ? failed : updated;
  if (!data) return loading;
  return <DataContext value={{ data, ...actions.forScreens }}>{children}</DataContext>;
}
