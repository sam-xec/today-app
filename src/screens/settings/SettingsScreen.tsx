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

export function SettingsScreen() {
  const { data, saveSettings } = useData();
  const offline = useOfflineStatus();
  const travelSet = Object.values(data.settings.travel).some((minutes) => minutes);
  const links: { href: string; icon: IconName; title: string; detail: string }[] = [
    { href: '#/settings/shifts', icon: 'shift', title: 'Shifts', detail: 'Enter a whole week at once' },
    { href: '#/settings/lectures', icon: 'lecture', title: 'Lectures', detail: count(data.lectures.length, 'weekly class', 'weekly classes') },
    { href: '#/settings/gym', icon: 'gym', title: 'Gym plan', detail: `${data.settings.gymPlan.filter((type) => type !== 'rest').length} days a week` },
    { href: '#/settings/travel', icon: 'travel', title: 'Travel time', detail: travelSet ? 'Used for when to leave' : 'Not set' },
    { href: '#/settings/backup', icon: 'backup', title: 'Backup', detail: data.settings.lastBackupAt ? `Last saved ${formatDate(toWallClock(data.settings.lastBackupAt).date, { day: 'numeric', month: 'long' })}` : 'Not backed up yet' },
  ];
  return (
    <main className="page">
      <header className="page-head"><h1>Settings</h1></header>
      <nav aria-label="Settings">
        <ul className="rows">
          {links.map((link) => (
            <li key={link.href}>
              <a className="row-main" href={link.href}>
                <Icon name={link.icon} />
                <span>{link.title}<small>{link.detail}</small></span>
                <Icon name="right" size={20} />
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <Choice
        label="Theme"
        options={THEMES}
        value={data.settings.theme}
        onChange={(theme) => void saveSettings({ ...data.settings, theme })}
      />
      <InstallHint />
      <p className="hint">{offline}</p>
    </main>
  );
}
