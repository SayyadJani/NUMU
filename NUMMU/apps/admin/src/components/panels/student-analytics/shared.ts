export type ProfileSectionTab =
  | 'overview'
  | 'questions'
  | 'topics'
  | 'assessments'
  | 'heatmap'
  | 'trends'
  | 'insights';

export function formatAnalyticsDate(iso?: string | null): string {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
}
