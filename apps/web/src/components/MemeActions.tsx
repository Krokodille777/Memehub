import { reportSchema } from '@memehub/shared';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { ApiError } from '../api/client';
import type { Meme } from '../api/contracts';
import { canModerate, useMe } from '../hooks/use-auth';
import { useDeleteMeme, useReportMeme } from '../hooks/use-memes';
import { errorMessage } from '../lib/errors';
import { signInUrl, useCurrentPath } from '../lib/navigation';
import { showToast } from '../lib/toast';
import { buttonStyles } from './button-styles';
import { Dialog } from './Dialog';
import { Field, FormError } from './Field';

const linkClass =
  'text-muted hover:text-ink rounded px-1 py-2 font-medium underline underline-offset-3';

export function MemeActions({ meme }: { meme: Meme }) {
  const { user } = useMe();
  const navigate = useNavigate();
  const path = useCurrentPath();
  const [openDialog, setOpenDialog] = useState<'report' | 'delete' | null>(null);
  const isOwn = user?.username === meme.author.username;
  const close = () => setOpenDialog(null);

  return (
    <div className="flex gap-4">
      {!isOwn && (
        <button
          type="button"
          onClick={() => (user ? setOpenDialog('report') : void navigate(signInUrl(path)))}
          className={linkClass}
        >
          Report
        </button>
      )}
      {canModerate(user, meme.author.username) && (
        <button type="button" onClick={() => setOpenDialog('delete')} className={linkClass}>
          Delete
        </button>
      )}
      {openDialog === 'report' && <ReportDialog memeId={meme.id} onClose={close} />}
      {openDialog === 'delete' && <DeleteDialog meme={meme} onClose={close} />}
    </div>
  );
}

function ReportDialog({ memeId, onClose }: { memeId: number; onClose: () => void }) {
  const report = useReportMeme(memeId);
  const [reason, setReason] = useState('');
  const [fieldError, setFieldError] = useState<string>();

  function submit() {
    const result = reportSchema.safeParse({ reason });
    if (!result.success) {
      setFieldError('Describe the problem in 5 to 500 characters.');
      return;
    }
    setFieldError(undefined);
    report.mutate(result.data.reason, {
      onSuccess: () => {
        showToast('Report sent');
        onClose();
      },
    });
  }

  const isRepeated = report.error instanceof ApiError && report.error.status === 409;

  return (
    <Dialog title="Report this meme" onClose={onClose}>
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        {report.error && (
          <FormError>
            {isRepeated ? 'You already reported this meme.' : errorMessage(report.error)}
          </FormError>
        )}
        <Field label="What’s wrong with it?" error={fieldError}>
          {(control) => (
            <textarea
              {...control}
              rows={4}
              maxLength={500}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
            />
          )}
        </Field>
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className={buttonStyles.ghost}>
            Cancel
          </button>
          <button type="submit" disabled={report.isPending} className={buttonStyles.primary}>
            Send report
          </button>
        </div>
      </form>
    </Dialog>
  );
}

function DeleteDialog({ meme, onClose }: { meme: Meme; onClose: () => void }) {
  const remove = useDeleteMeme(meme.id);
  const navigate = useNavigate();

  function confirm() {
    remove.mutate(undefined, {
      onSuccess: () => {
        showToast('Meme deleted');
        void navigate('/memes', { replace: true });
      },
    });
  }

  return (
    <Dialog title="Delete this meme?" onClose={onClose}>
      {remove.error && <FormError>{errorMessage(remove.error)}</FormError>}
      <p className="my-4">“{meme.title}” will disappear from Memehub. You can’t bring it back.</p>
      <div className="flex justify-end gap-2">
        <button type="button" onClick={onClose} className={buttonStyles.ghost}>
          Keep it
        </button>
        <button
          type="button"
          onClick={confirm}
          disabled={remove.isPending}
          className={buttonStyles.danger}
        >
          Delete
        </button>
      </div>
    </Dialog>
  );
}
