import { useEffect, useId, useRef } from 'react';
import type { ReactNode } from 'react';

interface DialogProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
}

// Монтируется уже открытым: родитель показывает его условием {isOpen && <Dialog />}
export function Dialog({ title, onClose, children }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="text-ink m-auto w-[min(28rem,calc(100vw-2rem))] rounded-xl bg-white p-6"
    >
      <h2 id={titleId} className="font-display mb-3 text-3xl leading-none font-black">
        {title}
      </h2>
      {children}
    </dialog>
  );
}
