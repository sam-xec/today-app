import { Icon } from '../../components/Icon.tsx';

export function SubHead({ title }: { title: string }) {
  return (
    <header className="page-head">
      <a className="back" href="#/settings"><Icon name="left" size={20} /> Settings</a>
      <h1>{title}</h1>
    </header>
  );
}
