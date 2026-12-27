import { buttonStyles } from '../components/button-styles';
import { Notice } from '../components/Notice';

export function CrashPage() {
  return (
    <main>
      <Notice
        isPage
        title="This page broke"
        text="Reload it. If that doesn’t help, go back to the start."
      >
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className={buttonStyles.primary}
          >
            Reload
          </button>
          {/* Обычная ссылка, а не Link: нужна полная перезагрузка приложения */}
          <a href="/" className={buttonStyles.secondary}>
            Go to start
          </a>
        </div>
      </Notice>
    </main>
  );
}
