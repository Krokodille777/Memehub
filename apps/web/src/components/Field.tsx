import { useId } from 'react';
import type { ReactNode } from 'react';

interface ControlProps {
  id: string;
  'aria-invalid': boolean;
  'aria-describedby': string | undefined;
  className: string;
}

interface FieldProps {
  label: string;
  hint?: string;
  error?: string;
  children: (props: ControlProps) => ReactNode;
}

const controlClass =
  'border-ink/40 aria-invalid:border-danger focus:border-ink min-h-12 w-full rounded-lg border-2 bg-white px-3 py-2 outline-none';

// Связывает подпись, подсказку и ошибку с полем, чтобы их прочитал и скринридер
export function Field({ label, hint, error, children }: FieldProps) {
  const id = useId();
  const noteId = `${id}-note`;
  const note = error ?? hint;

  return (
    <div>
      <label htmlFor={id} className="mb-1 block font-semibold">
        {label}
      </label>
      {children({
        id,
        'aria-invalid': error !== undefined,
        'aria-describedby': note ? noteId : undefined,
        className: controlClass,
      })}
      {note && (
        <p
          id={noteId}
          className={`mt-1 text-sm ${error ? 'text-danger font-medium' : 'text-muted'}`}
        >
          {note}
        </p>
      )}
    </div>
  );
}

export function FormError({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="bg-danger rounded-lg px-4 py-3 font-medium text-white">
      {children}
    </p>
  );
}
