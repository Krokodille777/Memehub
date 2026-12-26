import { useToast } from '../lib/toast';

export function Toaster() {
  const toast = useToast();

  // Контейнер есть всегда: иначе скринридер не заметит появившийся текст
  return (
    <div
      role="status"
      className="pointer-events-none fixed inset-x-4 top-4 z-20 flex justify-center"
    >
      {toast && (
        <p key={toast.id} className="bg-cat border-ink rounded-lg border-2 px-5 py-3 font-semibold">
          {toast.text}
        </p>
      )}
    </div>
  );
}
