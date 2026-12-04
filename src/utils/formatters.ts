export function formatUsd(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatMntFromUsd(amountUsd: number, usdRateMnt: number): string {
  const mnt = amountUsd * usdRateMnt;
  if (mnt >= 1_000_000_000) {
    return `≈ ₮${(mnt / 1_000_000_000).toFixed(2)} тэрбум`;
  }
  if (mnt >= 1_000_000) {
    return `≈ ₮${Math.round(mnt / 1_000_000)} сая`;
  }
  return `≈ ₮${new Intl.NumberFormat('en-US').format(Math.round(mnt))}`;
}

export function formatCompactUsd(amount: number): string {
  if (amount >= 1_000_000) {
    return `$${(amount / 1_000_000).toFixed(2)} сая`;
  }
  if (amount >= 1_000) {
    return `$${Math.round(amount / 1_000)} мянга`;
  }
  return formatUsd(amount);
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat('en-US').format(value);
}

export function downloadCsv(filename: string, rows: Array<Array<string | number>>): void {
  const csvContent = rows
    .map((row) =>
      row
        .map((cell) => {
          const text = String(cell ?? '').replace(/"/g, '""');
          return `"${text}"`;
        })
        .join(',')
    )
    .join('\n');

  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function formatMongoliaDateTime(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ulaanbaatar',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);

  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')} ${get('hour')}:${get('minute')}`;
}

export function formatMongoliaDate(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ulaanbaatar',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);

  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return `${get('year')} оны ${get('month')}-р сарын ${get('day')}`;
}

export function downloadMeetingIcs(params: {
  id: string;
  title: string;
  description: string;
  location: string;
  scheduledAt: string;
}): void {
  const dt = new Date(params.scheduledAt);
  const pad = (n: number) => String(n).padStart(2, '0');
  const formatIcsDate = (d: Date) =>
    `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;

  const endDt = new Date(dt.getTime() + 60 * 60 * 1000);
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//MiningPlatform//B2B Meeting//MN',
    'BEGIN:VEVENT',
    `UID:${params.id}@mining-platform.mn`,
    `DTSTART:${formatIcsDate(dt)}`,
    `DTEND:${formatIcsDate(endDt)}`,
    `SUMMARY:${params.title.replace(/\n/g, ' ')}`,
    `DESCRIPTION:${params.description.replace(/\n/g, ' ')}`,
    `LOCATION:${params.location.replace(/\n/g, ' ')}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `meeting-${params.id}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
