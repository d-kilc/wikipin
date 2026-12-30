// Runs on CloudFront before it looks for a puzzle. Puzzles are uploaded days ahead, and nobody gets
// one before its day has begun in the first time zone on Earth.
const FIRST_TIME_ZONE_MS = 14 * 60 * 60 * 1000;

// biome-ignore lint/correctness/noUnusedVariables: CloudFront calls it.
function handler(event) {
  const request = event.request;
  const parts = /^\/puzzles\/(\d{4}-\d\d-\d\d)\.json$/.exec(request.uri);
  const today = new Date(Date.now() + FIRST_TIME_ZONE_MS).toISOString().slice(0, 10);
  if (parts && parts[1] <= today) return request;

  // The same answer for a day in the future and for nonsense, so it gives nothing away.
  return {
    statusCode: 404,
    statusDescription: 'Not Found',
    headers: { 'cache-control': { value: 'no-store' } },
  };
}
