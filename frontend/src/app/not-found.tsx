import { statusActionClass, StatusScreen } from '@/components/foundry';
import { VirusIcon } from '@/components/icons';
import Link from 'next/link';

export default function NotFound() {
  return (
    <StatusScreen
      icon={
        <VirusIcon
          size={104}
          style={{ color: 'var(--fd-haz)' }}
        />
      }
      code="404"
      title="Page not found"
      message="The page you're looking for doesn't exist or has moved."
      actions={
        <Link
          href="/"
          className={statusActionClass}
        >
          Back to dashboard
        </Link>
      }
    />
  );
}
