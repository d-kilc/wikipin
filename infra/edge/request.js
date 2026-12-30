// Runs on CloudFront before it looks for a file. Pages have addresses without ".html", and only one
// domain. The others lead there. `DOMAIN` is added in src/edge.ts.
// biome-ignore lint/correctness/noUnusedVariables: CloudFront calls it.
function handler(event) {
  const request = event.request;
  const name = request.uri.slice(request.uri.lastIndexOf('/') + 1);
  // Files are at every domain, for pages that were open when the site moved.
  if (name.includes('.')) return request;

  if (request.headers.host.value !== DOMAIN) {
    const query = Object.keys(request.querystring)
      .map((key) => `${key}=${request.querystring[key].value}`)
      .join('&');
    const address = `https://${DOMAIN}${request.uri}${query === '' ? '' : `?${query}`}`;
    return { statusCode: 301, headers: { location: { value: address } } };
  }
  if (name !== '') request.uri += '.html';
  return request;
}
