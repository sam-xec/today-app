import { Icon } from '../../components/Icon.tsx';
import { useData } from '../../db/dataContext.ts';

export function SubHead({ title }: { title: string }) {
  const { setupDone } = useData().data.settings;
  return (
    <header className="page-head">
      <a className="back" href={setupDone ? '#/settings' : '#/today'}>
        <Icon name="left" size={20} /> {setupDone ? 'Settings' : 'Setup'}
      </a>
      <h1>{title}</h1>
    </header>
  );
}
