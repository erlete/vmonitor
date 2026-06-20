import { CautionRule, Panel } from '@/components/foundry';
import Link from 'next/link';

export default function UnauthorizedPage() {
  return (
    <div className="w-full max-w-2xl mx-auto px-5 pt-10">
      <Panel
        elevated
        className="p-8"
      >
        <CautionRule className="mb-6" />
        <div className="fd-mono text-5xl font-extrabold tracking-tight">
          401
        </div>
        <h1 className="text-xl font-semibold mt-2">Unauthorized</h1>
        <p className="text-[var(--fd-muted)] text-sm mt-1">
          Please log in to access this page.
        </p>
        <Link
          href="/"
          className="fd-mono text-xs uppercase tracking-wider inline-block mt-5 pb-1 border-b-2 border-[var(--fd-haz)]"
        >
          Back to dashboard
        </Link>
      </Panel>
    </div>
  );
}
