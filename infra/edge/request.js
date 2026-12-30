// Runs on CloudFront before it looks for a file. Pages have addresses without ".html".
// biome-ignore lint/correctness/noUnusedVariables: CloudFront calls it.
function handler(event) {
  const request = event.request;
  const name = request.uri.slice(request.uri.lastIndexOf('/') + 1);
  if (name !== '' && !name.includes('.')) request.uri += '.html';
  return request;
}
