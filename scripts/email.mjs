// Cloudflare Email Obfuscation herschrijft mailto-links naar /cdn-cgi/l/email-protection,
// een URL die een 404 geeft voor crawlers. De email_off-markering schakelt dat per pagina uit.
export function keepEmailLinks(html) {
  const open = html.match(/<body\b[^>]*>/i);
  const close = html.lastIndexOf('</body>');
  if (!open || close < 0) throw Error('Pagina zonder body');
  const start = open.index + open[0].length;
  return html.slice(0,start)+'<!--email_off-->'+html.slice(start,close)+'<!--/email_off-->'+html.slice(close);
}
