import { assessmentSamples } from '../data/assessmentSamples.js';
import { enforceClassificationCategory, enforceHumanReviewPolicy } from './classificationPolicy.js';

const sampleClassifications = {
  'technical-support': {
    category: 'Technical Support', priority: 'High', sentiment: 'Negative',
    summary: 'Desktop note syncing stopped after an app update and a restart did not help.',
    department: 'Technical Support', humanReviewRequired: false, humanReviewReason: null,
  },
  'billing-and-payments': {
    category: 'Billing and Payments', priority: 'High', sentiment: 'Negative',
    summary: 'The customer reports a duplicate subscription charge and asks for payment review.',
    department: 'Billing', humanReviewRequired: false, humanReviewReason: null,
  },
  'account-and-login': {
    category: 'Account and Login', priority: 'High', sentiment: 'Negative',
    summary: 'The customer cannot sign in and password reset emails have not arrived.',
    department: 'Account Support', humanReviewRequired: false, humanReviewReason: null,
  },
  'feature-request': {
    category: 'Feature Request', priority: 'Low', sentiment: 'Neutral',
    summary: 'The customer requests CSV export for dashboard reports.',
    department: 'Product', humanReviewRequired: false, humanReviewReason: null,
  },
  'general-inquiry': {
    category: 'General Inquiry', priority: 'Low', sentiment: 'Neutral',
    summary: 'The customer asks about trial length and whether a payment method is needed.',
    department: 'Customer Success', humanReviewRequired: false, humanReviewReason: null,
  },
  complaint: {
    category: 'Complaint', priority: 'Critical', sentiment: 'Negative',
    summary: 'The customer followed up twice about an outage without an update and is frustrated.',
    department: 'Support Leadership', humanReviewRequired: true,
    humanReviewReason: 'Repeated unresolved contacts and an ongoing outage require human review.',
  },
};

const demoResponseTemplates = {
  'Technical Support': (subject) => `Hello,\n\nThank you for contacting us about “${subject}”. We understand you are having a technical issue. If available, please share any error message and the steps that led to it. Please do not include passwords or verification codes.\n\nRegards,\nSupport Team`,
  'Billing and Payments': (subject) => `Hello,\n\nThank you for contacting us about “${subject}”. We understand billing questions can be concerning. If available, please share the invoice or transaction reference so the charge can be reviewed. Please do not send full card details.\n\nRegards,\nBilling Support`,
  'Account and Login': (subject) => `Hello,\n\nThank you for contacting us about “${subject}”. We understand you are having trouble with your account. Please tell us what happens when you try to sign in. For your security, do not send your password or verification codes.\n\nRegards,\nAccount Support`,
  'Feature Request': (subject) => `Hello,\n\nThank you for sharing your suggestion about “${subject}”. We appreciate hearing how you would use this feature. If there is a particular workflow it would support, please share a little more detail for the product team.\n\nRegards,\nSupport Team`,
  'General Inquiry': (subject) => `Hello,\n\nThank you for your question about “${subject}”. We would like to make sure we give you accurate information. Could you tell us which plan or offer you are considering?\n\nRegards,\nSupport Team`,
  Complaint: (subject) => `Hello,\n\nThank you for telling us about “${subject}”. We are sorry this has been frustrating, especially after your earlier contacts. If you have a ticket or incident reference, please share it so the support team can review the conversation.\n\nRegards,\nSupport Team`,
};

function normalized(value) {
  return typeof value === 'string' ? value.trim().toLowerCase() : '';
}

function classifyUnknownTicket(ticket) {
  const text = `${ticket.subject || ''}\n${ticket.message || ''}`.toLowerCase();
  const complaintSignals = /frustrat|dissatisf|poor service|still waiting|no response|no update|contacted support (?:twice|again|multiple)|unresolved|outage/.test(text);
  const billingSignals = /duplicate charge|duplicate payment|charged twice|refund|invoice|billing|payment|subscription/.test(text);
  const accountSignals = /account|password|sign in|login|log in|reset link|verification code/.test(text);
  const featureSignals = /feature request|could you add|please add|would be helpful|export/.test(text);
  const technicalSignals = /error|sync|connecting|crash|bug|not working|technical|outage/.test(text);
  const category = complaintSignals ? 'Complaint'
    : billingSignals ? 'Billing and Payments'
      : accountSignals ? 'Account and Login'
        : featureSignals ? 'Feature Request'
          : technicalSignals ? 'Technical Support'
            : 'General Inquiry';
  const priority = /critical|emergency|urgent|security breach|account compromised|fraud/.test(text) ? 'Critical'
    : category === 'Complaint' || category === 'Billing and Payments' || category === 'Account and Login' ? 'High'
      : category === 'Technical Support' ? 'Medium' : 'Low';
  const sentiment = /thank|happy|great|appreciate/.test(text) ? 'Positive'
    : /frustrat|angry|upset|cannot|can't|unable|stopped|charged twice|not working/.test(text) ? 'Negative' : 'Neutral';
  const departmentByCategory = {
    'Technical Support': 'Technical Support',
    'Billing and Payments': 'Billing',
    'Account and Login': 'Account Support',
    'Feature Request': 'Product',
    'General Inquiry': 'Customer Success',
    Complaint: 'Support Leadership',
  };
  return {
    category,
    priority,
    sentiment,
    summary: `Demo classification: ${ticket.subject || 'Customer support request'}.`,
    department: departmentByCategory[category],
    humanReviewRequired: false,
    humanReviewReason: null,
  };
}

export function classifyTicketInDemoMode(ticket) {
  const sample = assessmentSamples.find((item) => normalized(item.subject) === normalized(ticket.subject)
    && normalized(item.message) === normalized(ticket.message));
  const classification = sample ? sampleClassifications[sample.id] : classifyUnknownTicket(ticket);
  const correctedCategory = enforceClassificationCategory(classification, ticket);
  return enforceHumanReviewPolicy(correctedCategory, ticket);
}

export function generateResponseInDemoMode(ticket) {
  const category = Object.hasOwn(demoResponseTemplates, ticket.category) ? ticket.category : 'General Inquiry';
  return demoResponseTemplates[category](ticket.subject || 'your support request');
}
