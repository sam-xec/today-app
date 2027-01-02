import { useEffect } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { Icon, type IconName } from './components/Icon.tsx';
import { applyTheme } from './components/theme.ts';
import { ToastProvider } from './components/ToastProvider.tsx';
import { useRoute } from './components/useRoute.ts';
import { DataProvider } from './db/DataProvider.tsx';
import { useData } from './db/dataContext.ts';
import { isDate } from './domain/time.ts';
import { useAppUpdate } from './offline.ts';
import { BackupScreen } from './screens/settings/BackupScreen.tsx';
import { GymPlanScreen } from './screens/settings/GymPlanScreen.tsx';
import { SetupScreen } from './screens/firstUse/SetupScreen.tsx';
import { LecturesScreen } from './screens/settings/LecturesScreen.tsx';
import { SettingsScreen } from './screens/settings/SettingsScreen.tsx';
import { ShiftsScreen } from './screens/settings/ShiftsScreen.tsx';
import { TravelScreen } from './screens/settings/TravelScreen.tsx';
import { TasksScreen } from './screens/tasks/TasksScreen.tsx';
import { TodayScreen } from './screens/today/TodayScreen.tsx';
import { DayScreen } from './screens/week/DayScreen.tsx';
import { WeekScreen } from './screens/week/WeekScreen.tsx';

const TABS: { route: string; label: string; icon: IconName }[] = [
  { route: 'today', label: 'Today', icon: 'today' },
  { route: 'week', label: 'Week', icon: 'week' },
  { route: 'tasks', label: 'Tasks', icon: 'tasks' },
  { route: 'settings', label: 'Settings', icon: 'settings' },
];

function Screen({ route }: { route: string }) {
  const { setupDone } = useData().data.settings;
  const [name, date] = route.split('/');
  if (name === 'week') return <WeekScreen date={isDate(date) ? date : null} />;
  if (name === 'day' && isDate(date)) return <DayScreen key={date} date={date} />;
  if (name === 'shifts' && isDate(date)) return <ShiftsScreen week={date} />;
  switch (route) {
    case 'tasks': return <TasksScreen />;
    case 'settings': return <SettingsScreen />;
    case 'settings/shifts': return <ShiftsScreen />;
    case 'settings/lectures': return <LecturesScreen />;
    case 'settings/gym': return <GymPlanScreen />;
    case 'settings/backup': return <BackupScreen />;
    case 'settings/travel': return <TravelScreen />;
    default: return setupDone ? <TodayScreen /> : <SetupScreen />;
  }
}

function Shell() {
  const route = useRoute();
  const { theme, setupDone } = useData().data.settings;
  const update = useAppUpdate();
  const section = /^(day|shifts)\//.test(route) ? 'week' : (TABS.find((tab) => route.startsWith(tab.route))?.route ?? 'today');
  useEffect(() => applyTheme(theme), [theme]);
  useEffect(() => {
    // Ask the browser not to clear saved data when the device is low on space.
    if (setupDone) navigator.storage?.persist?.().catch(() => undefined);
  }, [setupDone]);
  return (
    <div className="app">
      {update && (
        <div className="update" role="status">
          <span>A new version is ready</span>
          <button className="button small" onClick={update}>Update</button>
        </div>
      )}
      <ErrorBoundary key={route}>
        <Screen route={route} />
      </ErrorBoundary>
      <nav className="tabs" aria-label="Main">
        {TABS.map((tab) => (
          <a key={tab.route} href={`#/${tab.route}`} aria-current={tab.route === section ? 'page' : undefined}>
            <span><Icon name={tab.icon} /></span>
            {tab.label}
          </a>
        ))}
      </nav>
    </div>
  );
}

const failed = (
  <main className="page">
    <header className="page-head"><h1>Your data could not be opened</h1></header>
    <p className="lead">Nothing has been deleted. Close any other tabs with Today open, then try again. Private browsing can also cause this.</p>
    <button className="button" onClick={() => location.reload()}>Try again</button>
  </main>
);

const updated = (
  <main className="page">
    <header className="page-head"><h1>Today was updated in another tab</h1></header>
    <p className="lead">Reload to carry on here. Everything you saved is kept.</p>
    <button className="button" onClick={() => location.reload()}>Reload</button>
  </main>
);

export function App() {
  return (
    <ToastProvider>
      <DataProvider loading={<main className="page" aria-busy="true"><p className="loading">Opening your day</p></main>} failed={failed} updated={updated}>
        <Shell />
      </DataProvider>
    </ToastProvider>
  );
}
