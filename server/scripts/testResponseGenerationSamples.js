import { assessmentSamples } from '../src/data/assessmentSamples.js';
import { classifyEmail, validateClassification } from '../src/services/groqService.js';
import { generateCustomerResponse, validateGeneratedResponse } from '../src/services/groqResponseService.js';

const stopWords = new Set([
  'about', 'after', 'again', 'also', 'been', 'being', 'could', 'from', 'have', 'into', 'just', 'like', 'more',
  'most', 'much', 'only', 'other', 'over', 'same', 'some', 'such', 'than', 'that', 'their', 'them', 'then',
  'there', 'these', 'they', 'this', 'those', 'through', 'under', 'very', 'what', 'when', 'where', 'which',
  'while', 'with', 'would', 'your', 'customer', 'please', 'help', 'issue', 'support', 'team', 'today',
]);

function findTopicOverlap(sample, response) {
  const terms = new Set(`${sample.subject} ${sample.message}`.toLowerCase().match(/[a-z0-9]{4,}/g) || []);
  const relevantTerms = [...terms].filter((term) => !stopWords.has(term));
  const responseText = response.toLowerCase();
  return relevantTerms.filter((term) => responseText.includes(term));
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
  for (const sample of assessmentSamples) {
    try {
      const classification = validateClassification(await classifyEmail({ subject: sample.subject, message: sample.message }));
      const response = validateGeneratedResponse(await generateCustomerResponse({
        customer: 'Assessment customer',
        subject: sample.subject,
        message: sample.message,
        ...classification,
      }));
      if (!response.trim()) throw new Error('Generated response is empty.');
      const topicOverlap = findTopicOverlap(sample, response);
      if (topicOverlap.length === 0) throw new Error('Generated response did not repeat any meaningful topic term from the ticket.');
      passed += 1;
      console.log(`[PASS] ${sample.id}: classification valid; response non-empty (${response.length} characters) and topic-relevant (${topicOverlap.length} matching ticket terms).`);
    } catch (error) {
      failed += 1;
      console.error(`[FAIL] ${sample.id}: ${error.message}`);
    }
  }

  console.log(`\nResponse-generation summary: ${passed} passed, ${failed} failed, ${passed + failed} total.`);
  if (failed > 0) process.exitCode = 1;
}

await main();
