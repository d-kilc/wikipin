// "Back to the game" leads to today's game. Whoever comes from a practice game goes back to that one.
const link = document.querySelector<HTMLAnchorElement>('.back a');

if (link && document.referrer.startsWith(`${location.origin}/?`)) link.href = document.referrer;
