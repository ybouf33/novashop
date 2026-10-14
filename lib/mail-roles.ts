export const MAIL_ROLES = {
  auth: { label: 'Reply / Authentication', description: 'Verification emails, authentication codes, password resets and admin invitations.' },
  support: { label: 'Support', description: 'Order and return questions from the contact form use this mailbox. Customer replies to store emails are directed here.' },
  contact: { label: 'Contact', description: 'Messages from the storefront contact form are sent to this mailbox using its SMTP credentials.' },
  orders: { label: 'Orders', description: 'Order notifications.' },
  marketing: { label: 'Marketing', description: 'Marketing campaign emails.' },
} as const;
export type MailRole = keyof typeof MAIL_ROLES;
export function isMailRole(value: unknown): value is MailRole { return typeof value === 'string' && Object.hasOwn(MAIL_ROLES, value); }
