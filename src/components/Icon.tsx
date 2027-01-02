/** Simple line icons, drawn on a 24 by 24 grid. */
const PATHS = {
  today: 'M7 15.5a5 5 0 0 1 10 0M3.5 15.5h17M8 19.5h8M12 5v2.2M5.4 7.9l1.5 1.5M18.6 7.9l-1.5 1.5',
  week: 'M4 6h16v14H4zM4 10.5h16M8.5 3.5V7M15.5 3.5V7',
  warning: 'M12 4 21 19.5H3L12 4ZM12 10v4.5M12 17v.1',
  grip: 'M5 9h14M5 15h14',
  more: 'M5.6 12h.8M11.6 12h.8M17.6 12h.8',
  edit: 'M4.5 19.5l1-4.2L16 4.8l3.2 3.2L8.7 18.5l-4.2 1ZM13.5 7.3l3.2 3.2',
  backup: 'M12 4v10M8 10.5l4 4 4-4M5 19.5h14',
  install: 'M12 14V4M8.5 7.5 12 4l3.5 3.5M8 10.5H6v9h12v-9h-2',
  offline: 'M12 3.5l7 2.5v5.5c0 4.5-3 7.7-7 9-4-1.3-7-4.5-7-9V6l7-2.5ZM9 12l2.2 2.2L15.2 10',
  out: 'M9 5h10v10M19 5 6 18',
  tasks: 'M4 7l1.5 1.5L8 6M4 16l1.5 1.5L8 15M12 7.5h8M12 16.5h8',
  settings: 'M4 8h9M17 8h3M4 16h3M11 16h9M15 6v4M9 14v4',
  lecture: 'M12 6.5C10 5 7 4.7 4 5v13c3-.3 6 0 8 1.5 2-1.5 5-1.8 8-1.5V5c-3-.3-6 0-8 1.5ZM12 6.5v13',
  shift: 'M4 9h16v10H4zM9 9V6h6v3M4 13h16',
  gym: 'M7 7v10M17 7v10M4 9.5v5M20 9.5v5M7 12h10',
  plus: 'M12 5v14M5 12h14',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  left: 'M14.5 6l-6 6 6 6',
  right: 'M9.5 6l6 6-6 6',
  up: 'M12 19V5M6 11l6-6 6 6',
  later: 'M12 5v14M6 13l6 6 6-6',
  trash: 'M5 7h14M10 7V4.5h4V7M7 7l1 12.5h8L17 7',
  close: 'M6.5 6.5l11 11M17.5 6.5l-11 11',
  travel: 'M12 20s6-5.5 6-10a6 6 0 1 0-12 0c0 4.5 6 10 6 10ZM12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z',
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 24 }: { name: IconName; size?: number }) {
  return (
    <svg className={`icon icon-${name}`} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}
