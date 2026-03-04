import { RefreshCw, Unplug } from 'lucide-react';
import { useI18n } from '../i18n';

interface OfflinePageProps {
  onRetry: () => void;
}

export function OfflinePage({ onRetry }: OfflinePageProps) {
  const { t } = useI18n();
  return (
    <div className="flex min-h-0 flex-1 items-center justify-center px-6 py-8">
      <div className="relative w-full max-w-3xl overflow-hidden rounded-[28px] border border-[hsl(var(--border))] bg-[hsl(var(--background-paper))] p-8 shadow-[var(--shadow-lg)] sm:p-10">
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-[radial-gradient(80%_100%_at_50%_100%,hsl(var(--accent)_/_0.16),transparent_70%)]" />

        <div className="relative flex flex-col items-center text-center">
          <div className="mb-6 flex items-center justify-center gap-10">
            <div className="offline-plug offline-plug-left flex h-14 w-14 items-center justify-center rounded-full border border-[hsl(var(--border-strong))] bg-[hsl(var(--background))] text-[hsl(var(--foreground-muted))]">
              <Unplug className="h-6 w-6" />
            </div>
            <div className="h-px w-20 bg-[hsl(var(--border))]" />
            <div className="offline-plug offline-plug-right flex h-14 w-14 items-center justify-center rounded-full border border-[hsl(var(--border-strong))] bg-[hsl(var(--background))] text-[hsl(var(--foreground-muted))]">
              <Unplug className="h-6 w-6 scale-x-[-1]" />
            </div>
          </div>

          <h2 className="text-[28px] font-display font-semibold tracking-tight text-[hsl(var(--foreground))] sm:text-[32px]">
            {t('offlineTitle')}
          </h2>
          <p className="mt-3 max-w-xl text-[15px] text-[hsl(var(--foreground-muted))] sm:text-base">
            {t('offlineHint')}
          </p>

          <button
            type="button"
            onClick={onRetry}
            className="mt-7 inline-flex items-center gap-2 rounded-full border border-[hsl(var(--border-strong))] bg-[hsl(var(--background))] px-5 py-2.5 text-sm font-semibold text-[hsl(var(--foreground))] transition hover:border-[hsl(var(--accent))]/40 hover:bg-[hsl(var(--background-paper))]"
          >
            <RefreshCw className="h-4 w-4" />
            {t('offlineRetry')}
          </button>
        </div>
      </div>
    </div>
  );
}