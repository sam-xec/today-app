import { useEffect, useId, useRef, type PointerEvent, type ReactNode } from 'react';
import { Icon } from './Icon.tsx';

/** How far down a finger has to pull before letting go closes the panel. */
const PULL_TO_CLOSE = 90;

interface Props {
  title: string;
  onClose: () => void;
  children: ReactNode;
}

/** A panel that slides up from the bottom. The browser's dialog handles focus and Escape. */
export function Sheet({ title, onClose, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const startedOutside = useRef(false);
  /** Where a finger went down on the top of the panel. Null when it is not being pulled. */
  const pulledFrom = useRef<number | null>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    dialog.querySelector('h2')!.focus(); // so its title is read out first
    return () => dialog.close();
  }, []);

  const startPull = (event: PointerEvent) => {
    const onButton = (event.target as Element).closest('button');
    if (event.pointerType !== 'touch' || onButton) return;
    pulledFrom.current = event.clientY;
    ref.current!.style.transition = 'none'; // stay right under the finger
  };
  const pull = (event: PointerEvent) => {
    if (pulledFrom.current === null) return;
    ref.current!.style.translate = `0 ${Math.max(0, event.clientY - pulledFrom.current)}px`;
  };
  const endPull = (event: PointerEvent) => {
    if (pulledFrom.current === null) return;
    const distance = event.type === 'pointerup' ? event.clientY - pulledFrom.current : 0;
    pulledFrom.current = null;
    ref.current!.style.transition = '';
    if (distance > PULL_TO_CLOSE) onClose();
    else ref.current!.style.translate = '';
  };

  return (
    <dialog
      ref={ref}
      className="sheet"
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onPointerDown={(event) => {
        startedOutside.current = event.target === ref.current;
      }}
      onClick={(event) => {
        // Both ends of the tap must be outside, so dragging to select text does not close it.
        if (event.target === ref.current && startedOutside.current) onClose();
      }}
    >
      <div className="sheet-body">
        <header className="sheet-head" onPointerDown={startPull} onPointerMove={pull} onPointerUp={endPull} onPointerCancel={endPull}>
          <h2 id={titleId} tabIndex={-1}>{title}</h2>
          <button className="icon-button" onClick={onClose} aria-label="Close">
            <Icon name="close" size={20} />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
