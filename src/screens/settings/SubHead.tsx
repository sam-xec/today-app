import { Icon } from '../../components/Icon.tsx';
import { useData } from '../../db/dataContext.ts';

interface Props {
  title: string;
  /** Where Back goes. Left out, it is Settings, or Setup during first use. */
  back?: { href: string; label: string };
}

export function SubHead({ title, back }: Props) {
  const { setupDone } = useData().data.settings;
  const { href, label } = back ?? (setupDone ? { href: '#/settings', label: 'Settings' } : { href: '#/today', label: 'Setup' });
  return (
    <header className="page-head">
      <a className="back" href={href}><Icon name="left" size={20} /> {label}</a>
      <h1>{title}</h1>
    </header>
  );
}
