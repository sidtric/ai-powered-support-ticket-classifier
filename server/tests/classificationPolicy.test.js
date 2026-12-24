import test from 'node:test';
import assert from 'node:assert/strict';
import { enforceClassificationCategory, enforceHumanReviewPolicy } from '../src/services/classificationPolicy.js';
import { assessmentSamples } from '../src/data/assessmentSamples.js';

function classification(overrides = {}) {
  return {
    category: 'General Inquiry',
    priority: 'Low',
    sentiment: 'Neutral',
    summary: 'The customer has a question.',
    department: 'Customer Support',
    humanReviewRequired: false,
    humanReviewReason: null,
    ...overrides,
  };
}

test('forces review for Critical priority when AI review flag is false', () => {
  const result = enforceHumanReviewPolicy(classification({ priority: 'Critical' }), { subject: 'Urgent issue', message: 'Please help.' });
  assert.equal(result.humanReviewRequired, true);
  assert.match(result.humanReviewReason, /Critical priority/);
  assert.equal(result.category, 'General Inquiry');
  assert.equal(result.summary, 'The customer has a question.');
});

test('forces review for suspicious account access when AI review flag is false', () => {
  const result = enforceHumanReviewPolicy(classification(), { subject: 'Unknown login', message: 'There was an unrecognized login to my account.' });
  assert.equal(result.humanReviewRequired, true);
  assert.match(result.humanReviewReason, /unauthorized account access/i);
});

test('forces review for fraud and privacy-related concerns', () => {
  const fraud = enforceHumanReviewPolicy(classification(), { subject: 'Fraudulent transfer', message: 'I see a fraudulent transfer I did not make.' });
  const privacy = enforceHumanReviewPolicy(classification(), { subject: 'Personal data exposed', message: 'My personal data was exposed to another customer.' });
  assert.equal(fraud.humanReviewRequired, true);
  assert.match(fraud.humanReviewReason, /fraud/i);
  assert.equal(privacy.humanReviewRequired, true);
  assert.match(privacy.humanReviewReason, /privacy/i);
});

test('does not require review for an ordinary low-risk request', () => {
  const result = enforceHumanReviewPolicy(classification(), { subject: 'Trial length', message: 'How long is the free trial?' });
  assert.equal(result.humanReviewRequired, false);
  assert.equal(result.humanReviewReason, null);
});

test('preserves an existing AI review flag and reason', () => {
  const aiResult = classification({ humanReviewRequired: true, humanReviewReason: 'The customer reports repeated unresolved outages.' });
  const result = enforceHumanReviewPolicy(aiResult, { subject: 'Outage', message: 'Still unresolved.' });
  assert.strictEqual(result, aiResult);
  assert.equal(result.humanReviewReason, 'The customer reports repeated unresolved outages.');
});

test('corrects the exact duplicate-charge refund assessment from Complaint to Billing and Payments', () => {
  const billingSample = assessmentSamples.find((sample) => sample.id === 'billing-and-payments');
  const aiResult = classification({
    category: 'Complaint',
    priority: 'High',
    sentiment: 'Negative',
    summary: 'The customer reports a duplicate subscription charge and requests a refund.',
    department: 'Billing',
  });
  const corrected = enforceClassificationCategory(aiResult, billingSample);
  assert.equal(corrected.category, 'Billing and Payments');
  assert.equal(corrected.priority, aiResult.priority);
  assert.equal(corrected.sentiment, aiResult.sentiment);
  assert.equal(corrected.summary, aiResult.summary);
  assert.equal(corrected.department, aiResult.department);
});

test('preserves Complaint for a duplicate charge accompanied by explicit service dissatisfaction', () => {
  const result = enforceClassificationCategory(classification({ category: 'Complaint' }), {
    subject: 'Still waiting on the duplicate charge',
    message: 'I contacted support twice and am frustrated that no one has responded about the refund.',
  });
  assert.equal(result.category, 'Complaint');
});
