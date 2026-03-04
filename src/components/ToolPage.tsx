import { LucideIcon } from 'lucide-react';

interface ToolPageProps {
  title: string;
  description: string;
  Icon: LucideIcon;
  hint?: string;
}

export function ToolPage({ title, description, Icon, hint }: ToolPageProps) {
  return (
    <div className="flex-1 overflow-y-auto">
      <div className="mx-auto flex min-h-full w-full max-w-[720px] flex-col items-center justify-center px-6 py-16 text-center">
        <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--background-paper))] text-[hsl(var(--foreground-muted))]">
          <Icon className="h-7 w-7" />
        </div>
        <h2 className="text-3xl font-semibold tracking-tight text-[hsl(var(--foreground))]">{title}</h2>
        <p className="mt-3 max-w-[56ch] text-[15px] leading-relaxed text-[hsl(var(--foreground-muted))]">
          {description}
        </p>
        {hint && (
          <p className="mt-6 rounded-full border border-[hsl(var(--border))] bg-[hsl(var(--muted))] px-4 py-2 text-xs font-medium text-[hsl(var(--foreground-subtle))]">
            {hint}
          </p>
        )}
      </div>
    </div>
  );
}
