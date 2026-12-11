// How good a score out of 100 looks, the same on the web and in the app:
// 'good' (green) from 85, 'warm' (amber) from 60, 'bad' (red) below.
export function scoreTone(score) {
  if (score >= 85) return 'good';
  if (score >= 60) return 'warm';
  return 'bad';
}
