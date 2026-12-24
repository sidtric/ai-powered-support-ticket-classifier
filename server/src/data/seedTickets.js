const sampleMessages = {
  'TKT-2849': 'I was charged twice for my monthly plan this morning. Could you check the duplicate payment and let me know when it will be refunded?',
  'TKT-2848': 'The team calendar integration stopped connecting after I changed my account password. I have tried reconnecting it a few times.',
  'TKT-2847': 'Please update the email address on my account to the one listed above. Let me know if you need anything else from me.',
  'TKT-2846': 'It would be helpful if custom reports could be exported as CSV files. This would make our monthly review much easier.',
  'TKT-2845': 'I am not receiving the password reset email. I checked my spam folder and tried twice but nothing arrived.',
  'TKT-2844': 'I am considering switching to the annual plan. Can you explain how billing works when I change from monthly?',
  'TKT-2843': 'The dashboard appears to be showing yesterday’s information even after I refreshed the page. Is there a delay in updates?',
  'TKT-2842': 'Please close our workspace at the end of this billing period and confirm that the subscription will not renew.',
};

const records = [
  ['TKT-2849', 'Maya Chen', 'maya.chen@email.com', 'Charged twice for my monthly plan', 'Billing and Payments', 'Critical', 'Open', '2026-12-24T10:30:00.000Z'],
  ['TKT-2848', 'Oliver Grant', 'oliverg@northstar.io', 'Can’t connect my team calendar', 'Technical Support', 'High', 'In Progress', '2026-12-24T08:10:00.000Z'],
  ['TKT-2847', 'Aisha Patel', 'aisha.patel@email.com', 'Request to update account email', 'Account and Login', 'Medium', 'Open', '2026-12-23T13:45:00.000Z'],
  ['TKT-2846', 'Ethan Brooks', 'ethan@brooksdesign.co', 'Feature request: custom report exports', 'Feature Request', 'Low', 'Resolved', '2026-12-23T09:20:00.000Z'],
  ['TKT-2845', 'Sofia Andersson', 'sofia.a@email.com', 'Unable to reset my password', 'Account and Login', 'High', 'In Progress', '2026-12-22T16:05:00.000Z'],
  ['TKT-2844', 'Noah Williams', 'noah@littleoak.com', 'Question about the annual plan', 'Billing and Payments', 'Low', 'Resolved', '2026-12-22T11:00:00.000Z'],
  ['TKT-2843', 'Priya Nair', 'priya.nair@email.com', 'Dashboard shows outdated information', 'Technical Support', 'Medium', 'Open', '2026-12-21T14:15:00.000Z'],
  ['TKT-2842', 'Lucas Meyer', 'lucas@meier.studio', 'Please close my workspace', 'Account and Login', 'Low', 'Resolved', '2026-12-21T08:40:00.000Z'],
];

export const seedTickets = records.map(([id, customer, email, subject, category, priority, status, createdAt]) => ({
  id,
  customer,
  email,
  subject,
  message: sampleMessages[id],
  status,
  createdAt,
  category,
  priority,
}));
