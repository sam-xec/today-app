import { useRef, useState } from 'react';
import { Icon } from '../../components/Icon.tsx';
import { Sheet } from '../../components/Sheet.tsx';
import { useToast } from '../../components/toastContext.ts';
import { useData } from '../../db/dataContext.ts';
import { afterBackup, compareData, makeBackup, readBackup, type ListChange } from '../../domain/backup.ts';
import { freshData } from '../../domain/sampleData.ts';
import { formatDate, toWallClock } from '../../domain/time.ts';
import type { AppData } from '../../domain/types.ts';
import { saveFile } from './saveFile.ts';
import { SubHead } from './SubHead.tsx';

function describe({ added, changed, removed }: ListChange): string {
  return [added && `${added} added`, changed && `${changed} changed`, removed && `${removed} removed`]
    .filter(Boolean)
    .join(', ');
}

export function BackupScreen() {
  const { data, saveSettings, replaceAll } = useData();
  const toast = useToast();
  const picker = useRef<HTMLInputElement>(null);
  const [incoming, setIncoming] = useState<{ data: AppData; exportedAt: string } | null>(null);
  const [wiping, setWiping] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const { lastBackupAt } = data.settings;

  const exportAll = async () => {
    const now = Date.now();
    const settings = afterBackup(data.settings, now);
    const saved = await saveFile(`today-backup-${toWallClock(now).date}.json`, makeBackup({ ...data, settings }, now));
    if (!saved) return;
    if (await saveSettings(settings)) toast('Backup saved.');
  };
  const choose = async (file: File | undefined) => {
    if (!file) return;
    const result = readBackup(await file.text());
    setProblem(result.ok ? null : `${result.problem} Nothing was changed.`);
    if (result.ok) setIncoming(result);
  };
  const replace = async (next: AppData, message: string) => {
    const before = data;
    setIncoming(null);
    setWiping(false);
    if (!(await replaceAll(next))) return false;
    toast(message, { label: 'Undo', run: () => void replaceAll(before) });
    return true;
  };

  const changes = incoming && compareData(data, incoming.data);
  const exported = incoming && Date.parse(incoming.exportedAt);
  return (
    <main className="page">
      <SubHead title="Backup" />
      <p className="lead">
        Your data is only on this device. Save a copy now and then, and use it to move to another phone or laptop.
      </p>
      <section className="form card padded" aria-label="Your backup">
        <p className="status">
          <Icon name={lastBackupAt ? 'check' : 'backup'} size={20} />
          {lastBackupAt ? `Last saved ${formatDate(toWallClock(lastBackupAt).date)}.` : 'Not backed up yet.'}
        </p>
        <button className="button" onClick={() => void exportAll()}>Save a backup</button>
        <button className="button quiet" onClick={() => picker.current!.click()}>Bring back a backup</button>
        <input
          ref={picker}
          hidden
          type="file"
          accept=".json,application/json"
          aria-label="Backup file"
          onChange={(event) => {
            void choose(event.target.files?.[0]);
            event.target.value = ''; // so the same file can be chosen again
          }}
        />
        {problem && <p className="problem" role="alert">{problem}</p>}
      </section>
      <section className="group">
        <h2>Start again</h2>
        <p className="lead">Deletes everything in Today on this device. Gym Log is not affected.</p>
        <button className="button quiet danger-text" onClick={() => setWiping(true)}>Delete everything</button>
      </section>

      {incoming && changes && (
        <Sheet title="Replace your data?" onClose={() => setIncoming(null)}>
          <p>
            {exported ? `This backup is from ${formatDate(toWallClock(exported).date)}. ` : ''}
            {changes.lists.length === 0 && !changes.settings
              ? 'It matches what you have now.'
              : 'It will replace what is on this device:'}
          </p>
          <ul className="changes">
            {changes.lists.map((list) => <li key={list.label}><strong>{list.label}</strong> {describe(list)}</li>)}
            {changes.settings && <li><strong>Settings</strong> changed</li>}
          </ul>
          <div className="form-actions">
            <button className="button quiet" onClick={() => setIncoming(null)}>Cancel</button>
            <button className="button" onClick={() => void replace(incoming.data, 'Backup brought back.')}>Replace</button>
          </div>
        </Sheet>
      )}
      {wiping && (
        <Sheet title="Delete everything?" onClose={() => setWiping(false)}>
          <p>This deletes your lectures, shifts, tasks, gym days and settings. Save a backup first if you might want them.</p>
          <div className="form-actions">
            <button className="button quiet" onClick={() => setWiping(false)}>Cancel</button>
            <button
              className="button danger"
              onClick={() => {
                void replace(freshData(data.settings.theme, Date.now()), 'Everything was deleted.').then((done) => {
                  if (done) location.hash = '#/today';
                });
              }}
            >
              Delete
            </button>
          </div>
        </Sheet>
      )}
    </main>
  );
}
