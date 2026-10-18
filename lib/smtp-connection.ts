/** Standard submission ports have fixed TLS modes; custom ports keep the selected mode. */
export function smtpSecurity(port: number, secure: boolean, ignoreTLS = false) {
  if (ignoreTLS) {
    if (port === 465) throw new Error("Port 465 requires SSL/TLS. Choose a plaintext SMTP port supplied by your email host.");
    return { secure: false, requireTLS: false, ignoreTLS: true };
  }
  const implicit = port === 465 ? true : port === 587 || port === 25 ? false : secure;
  return { secure: implicit, requireTLS: !implicit };
}
export function smtpErrorMessage(error: unknown): string {
  const err = error as { code?: string; message?: string; response?: string };
  const detail = `${err?.message || ''} ${err?.response || ''}`;
  if (/454.*TLS|TLS not available/i.test(detail)) return 'The mail server cannot start TLS (454). Ask your email host to repair STARTTLS, or use their supported port 465 with SSL/TLS. The connection was not downgraded to unencrypted email.';
  if (/wrong version number|unknown protocol/i.test(detail)) return 'SMTP encryption does not match the server. Use the provider’s SMTP hostname: port 465 uses SSL/TLS; port 587 uses STARTTLS. Check that this is a mail server, not a website or proxy.';
  if (err?.code === 'ECONNRESET') return 'The mail server dropped the connection during the TLS handshake (read ECONNRESET). Its postmaster must repair the mail server’s TLS configuration (this is the same local TLS problem a 454 STARTTLS response indicates); nothing was sent unencrypted.';
  if (/certificate|self.signed|CERT_/i.test(detail + (err?.code || ''))) return 'The mail server’s TLS certificate is invalid or does not match the SMTP hostname. Use the hostname supplied by your email provider or ask them to fix its certificate.';
  if (err?.code === 'EAUTH') return 'Authentication failed. Check this mailbox’s username and password (or app password).';
  if (err?.code === 'ECONNREFUSED') return 'SMTP connection refused. Check the provider’s SMTP hostname and port.';
  if (err?.code === 'ETIMEDOUT' || err?.code === 'ETIMEOUT') return 'SMTP connection timed out. Check the hostname, port and hosting firewall.';
  return err?.message || 'Failed to send test email.';
}
