const highRiskSignals = [
  {
    reason: 'The message reports suspicious or unauthorized account access and requires security review.',
    pattern: /\b(?:unauthori[sz]ed|suspicious|unrecognized|unknown)\s+(?:account\s+)?(?:access|login|log[- ]?in|sign[- ]?in|device|session|activity)\b|\b(?:someone|another person|a stranger)\s+(?:has\s+)?(?:accessed|logged in|signed in|got into)\b|\baccessed\s+(?:my\s+)?(?:account|profile|email)\b.{0,40}\bwithout\s+(?:my\s+)?(?:permission|consent|authori[sz]ation)\b/i,
  },
  {
    reason: 'The message suggests an account may be compromised and requires security review.',
    pattern: /\b(?:account|email|profile)\s+(?:(?:has been|was|is|may be|might be|could be)\s+)?(?:hacked|compromised|taken over)\b|\b(?:account compromise|security breach(?:es)?|breached account)\b/i,
  },
  {
    reason: 'The message reports possible fraud or suspicious financial activity and requires review.',
    pattern: /\b(?:fraud|fraudulent|scam|identity theft|stolen card)\b|\b(?:suspicious|unauthori[sz]ed|unrecognized)\s+(?:charge|payment|purchase|transaction|transfer|financial activity)\b|\b(?:charge|payment|purchase|transaction|transfer)\b.{0,40}\b(?:wasn['’]?t mine|was not mine|not mine|do not recognize|don['’]?t recognize)\b/i,
  },
  {
    reason: 'The message raises a privacy or personal-data exposure concern and requires review.',
    pattern: /\b(?:privacy violation|privacy concern|personal data (?:was )?(?:exposed|leaked|disclosed)|data breach(?:es)?|data leak|data was exposed|data was leaked|private information (?:was )?(?:exposed|shared|leaked))\b/i,
  },
  {
    reason: 'The message raises a legal or regulatory concern and requires review.',
    pattern: /\b(?:legal action|lawsuit|attorney|lawyer|subpoena|court order|regulator|regulatory complaint)\b/i,
  },
  {
    reason: 'The message raises a safety or potential harm concern and requires review.',
    pattern: /\b(?:safety concern|unsafe|dangerous|physical harm|risk of harm|threatened|injury|life[- ]threatening|self[- ]harm)\b/i,
  },
];

const clearBillingRequest = /\b(?:duplicate charge|duplicate payment|charged twice|charged multiple times|double[- ]charged|refund(?:ed|s)?|incorrect charge|billing dispute)\b/i;
const explicitServiceComplaint = /\b(?:frustrat\w*|dissatisf\w*|poor service|bad service|unresolved|still waiting|no response|no update|ignored|repeatedly contacted|contacted support (?:twice|again|multiple times)|support (?:has not|hasn't|did not|didn't) respond|outage)\b/i;

export function enforceClassificationCategory(classification, { subject = '', message = '' } = {}) {
  if (classification.category !== 'Complaint') return classification;
  const ticketText = `${subject}\n${message}`;
  if (!clearBillingRequest.test(ticketText) || explicitServiceComplaint.test(ticketText)) return classification;
  return { ...classification, category: 'Billing and Payments' };
}

export function detectHighRiskConcern({ subject = '', message = '' } = {}) {
  const content = `${subject}\n${message}`;
  return highRiskSignals.find(({ pattern }) => pattern.test(content))?.reason ?? null;
}

export function enforceHumanReviewPolicy(classification, ticket) {
  if (classification.humanReviewRequired) return classification;

  const detectedReason = detectHighRiskConcern(ticket);
  if (detectedReason) {
    return {
      ...classification,
      humanReviewRequired: true,
      humanReviewReason: detectedReason,
    };
  }

  if (classification.priority === 'Critical') {
    return {
      ...classification,
      humanReviewRequired: true,
      humanReviewReason: 'Critical priority requires human review.',
    };
  }

  return classification;
}
