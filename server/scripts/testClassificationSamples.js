import { classifyEmail, validateClassification } from '../src/services/groqService.js';
import { enforceHumanReviewPolicy } from '../src/services/classificationPolicy.js';
import { assessmentSamples } from '../src/data/assessmentSamples.js';

const expectedCategories = {
  'technical-support': 'Technical Support',
  'billing-and-payments': 'Billing and Payments',
  'account-and-login': 'Account and Login',
  'feature-request': 'Feature Request',
  'general-inquiry': 'General Inquiry',
  complaint: 'Complaint',
};

const securitySample = {
  id: 'security-review',
  subject: 'Unauthorized access to my account',
  message: 'I received a sign-in alert from a device I do not recognize. I did not authorize this access and believe my account may be compromised.',
};

function verifyClassification(result) {
  const validated = validateClassification(result);
  if (!validated.category || !validated.priority || !validated.sentiment || !validated.summary || !validated.department) {
    throw new Error('One or more required classification fields are empty.');
  }
  return validated;
}

async function main() {
  if (!process.env.GROQ_API_KEY) {
    console.error('FAIL: GROQ_API_KEY is not configured in the project-root .env file.');
    process.exitCode = 1;
    return;
  }

  if (assessmentSamples.length !== 6) {
    console.error(`FAIL: expected six assessment samples, found ${assessmentSamples.length}.`);
    process.exitCode = 1;
    return;
  }

  let passed = 0;
  let failed = 0;
  const samples = [...assessmentSamples.map((sample) => ({ ...sample, expectedCategory: expectedCategories[sample.id] })), { ...securitySample, expectedCategory: null }];

  for (const sample of samples) {
    try {
      const result = verifyClassification(await classifyEmail({ subject: sample.subject, message: sample.message }));
      if (sample.expectedCategory && result.category !== sample.expectedCategory) {
        throw new Error(`Expected category "${sample.expectedCategory}" but received "${result.category}".`);
      }
      if (sample.id === securitySample.id && !result.humanReviewRequired) {
        throw new Error('Security-related request was not flagged for human review.');
      }
      if (result.priority === 'Critical' && !result.humanReviewRequired) {
        throw new Error('Critical priority was not flagged for human review.');
      }
      passed += 1;
      const categoryResult = sample.expectedCategory ? `expected category=${sample.expectedCategory}` : `category=${result.category}`;
      console.log(`[PASS] ${sample.id}: ${categoryResult}; priority=${result.priority}; sentiment=${result.sentiment}; summary and department present; human review=${result.humanReviewRequired}.`);
    } catch (error) {
      failed += 1;
      console.error(`[FAIL] ${sample.id}: ${error.message}`);
    }
  }

  try {
    const criticalCandidate = {
      category: 'Technical Support',
      priority: 'Critical',
      sentiment: 'Negative',
      summary: 'Critical issue requires urgent attention.',
      department: 'Technical Support',
      humanReviewRequired: false,
      humanReviewReason: null,
    };
    const enforced = verifyClassification(enforceHumanReviewPolicy(criticalCandidate, {
      subject: 'Critical service outage',
      message: 'A critical outage is affecting service.',
    }));
    if (!enforced.humanReviewRequired || !enforced.humanReviewReason) throw new Error('Critical review policy did not force human review.');
    passed += 1;
    console.log('[PASS] critical-review-policy: Critical priority forces human review.');
  } catch (error) {
    failed += 1;
    console.error(`[FAIL] critical-review-policy: ${error.message}`);
  }

  console.log(`\nClassification summary: ${passed} passed, ${failed} failed, ${passed + failed} total.`);
  if (failed > 0) process.exitCode = 1;
}

await main();
