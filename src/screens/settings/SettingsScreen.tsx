import { Choice } from '../../components/fields.tsx';
import { Icon, type IconName } from '../../components/Icon.tsx';
import { InstallHint } from '../../components/InstallHint.tsx';
import { useData } from '../../db/dataContext.ts';
import { formatDate, toWallClock } from '../../domain/time.ts';
import { useOfflineStatus } from '../../offline.ts';
import type { Theme } from '../../domain/types.ts';

const THEMES = [
  { value: 'auto', label: 'Automatic' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
] as const satisfies readonly { value: Theme; label: string }[];

function count(number: number, one: string, many: string): string {
  return number === 0 ? `No ${many} yet` : `${number} ${number === 1 ? one : many}`;
}

function SettingsLink({ href, icon, title, detail }: { href: string; icon: IconName; title: string; detail: string }) {
  return (
    <li>
      <a className="row-main" href={href}>
        <span className={`tile ${icon}`}><Icon name={icon} size={20} /></span>
        <span>{title}<small>{detail}</small></span>
        <Icon name="right" size={20} />
      </a>
    </li>
  );
}

export function SettingsScreen() {
  const { data, saveSettings } = useData();
  const { lectures, settings } = data;
  const offline = useOfflineStatus();
  const travelSet = Object.values(settings.travel).some(Boolean);
  const gymDays = settings.gymPlan.filter((type) => type !== 'rest').length;
  const lastBackup = settings.lastBackupAt && formatDate(toWallClock(settings.lastBackupAt).date, { day: 'numeric', month: 'long' });
  return (
    <main className="page">
      <header className="page-head"><h1>Settings</h1></header>
      <nav aria-label="Settings">
        <ul className="card rows">
          <SettingsLink href="#/settings/shifts" icon="shift" title="Shifts" detail="Enter a whole week at once" />
          <SettingsLink href="#/settings/lectures" icon="lecture" title="Lectures" detail={count(lectures.length, 'weekly class', 'weekly classes')} />
          <SettingsLink href="#/settings/gym" icon="gym" title="Gym plan" detail={`${gymDays} ${gymDays === 1 ? 'day' : 'days'} a week`} />
          <SettingsLink href="#/settings/travel" icon="travel" title="Travel time" detail={travelSet ? 'Used for when to leave' : 'Not set'} />
          <SettingsLink href="#/settings/backup" icon="backup" title="Backup" detail={lastBackup ? `Last saved ${lastBackup}` : 'Not backed up yet'} />
        </ul>
      </nav>
      <Choice
        label="Theme"
        options={THEMES}
        value={settings.theme}
        onChange={(theme) => void saveSettings({ ...settings, theme })}
      />
      <InstallHint />
      <p className="status"><Icon name="offline" size={20} /> {offline}</p>
    </main>
  );
}
