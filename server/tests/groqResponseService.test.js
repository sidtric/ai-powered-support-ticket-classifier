import test from 'node:test';
import assert from 'node:assert/strict';
import { generateCustomerResponse, parseGeneratedResponse, validateGeneratedResponse } from '../src/services/groqResponseService.js';

test('validates a well-formed Groq response draft', () => {
  const draft = 'Hello, thank you for contacting our support team. We understand your concern and would be glad to help. Could you please share the relevant details so we can investigate this further?';
  assert.equal(parseGeneratedResponse({ choices: [{ message: { content: JSON.stringify({ response: draft }) } }] }), draft);
});

test('rejects malformed JSON and missing response text', () => {
  assert.throws(() => parseGeneratedResponse({ choices: [{ message: { content: 'not json' } }] }), /malformed/);
  assert.throws(() => parseGeneratedResponse({ choices: [{ message: { content: '{"response":""}' } }] }), /too short/);
});

test('rejects drafts outside the allowed length', () => {
  assert.throws(() => validateGeneratedResponse('too short'), /too short/);
  assert.throws(() => validateGeneratedResponse('x'.repeat(6001)), /too long/);
});

test('reports Groq HTTP failures without exposing credentials', async () => {
  const originalFetch = globalThis.fetch;
  const originalKey = process.env.GROQ_API_KEY;
  process.env.GROQ_API_KEY = 'test-only-placeholder';
  globalThis.fetch = async () => ({ ok: false, status: 503 });
  try {
    await assert.rejects(generateCustomerResponse({ subject: 'Help', message: 'Please help with this issue.' }), /HTTP 503/);
  } finally {
    globalThis.fetch = originalFetch;
    if (originalKey === undefined) delete process.env.GROQ_API_KEY;
    else process.env.GROQ_API_KEY = originalKey;
  }
});

test('reports network failures with a safe error', async () => {
  const originalFetch = globalThis.fetch;
  const originalKey = process.env.GROQ_API_KEY;
  process.env.GROQ_API_KEY = 'test-only-placeholder';
  globalThis.fetch = async () => { throw new Error('socket unavailable'); };
  try {
    await assert.rejects(generateCustomerResponse({ subject: 'Help', message: 'Please help with this issue.' }), /network error/);
  } finally {
    globalThis.fetch = originalFetch;
    if (originalKey === undefined) delete process.env.GROQ_API_KEY;
    else process.env.GROQ_API_KEY = originalKey;
  }
});
