const MADRID_TZ = 'Europe/Madrid';

const madridDateTime = new Intl.DateTimeFormat('en-GB', {
  timeZone: MADRID_TZ,
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

export function formatMadridDateTime(value: string | null | undefined): string {
  if (!value) return 'N/A';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return 'N/A';
  return madridDateTime.format(d);
}
