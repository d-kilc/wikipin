// Runs on CloudFront before it answers a browser. `HEADERS` is added in src/edge.ts.
// biome-ignore lint/correctness/noUnusedVariables: CloudFront calls it.
function handler(event) {
  const response = event.response;
  for (const name in HEADERS) response.headers[name] = { value: HEADERS[name] };
  return response;
}
