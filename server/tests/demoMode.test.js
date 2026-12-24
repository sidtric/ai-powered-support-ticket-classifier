import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const temporaryDirectory = await mkdtemp(join(tmpdir(), 'email-support-demo-tests-'));
process.env.TICKET_DATA_FILE = join(temporaryDirectory, 'tickets.json');
await writeFile(process.env.TICKET_DATA_FILE, '[]\n', 'utf8');
delete process.env.GROQ_API_KEY;

const store = await import('../src/services/ticketStore.js');
const { setAIMode, getAIMode, isLiveAIConfigured } = await import('../src/services/aiMode.js');
const { classifyTicketById } = await import('../src/services/classificationService.js');
const { generateResponseForTicket } = await import('../src/services/responseGenerationService.js');
const { classifyTicketInDemoMode, generateResponseInDemoMode } = await import('../src/services/demoAiService.js');

test('demo mode works without a Groq API key and marks generated results as demo data', async (t) => {
  t.after(() => rm(temporaryDirectory, { recursive: true, force: true }));

  assert.equal(isLiveAIConfigured(), false);
  setAIMode('demo');
  assert.equal(getAIMode(), 'demo');

  const ticket = await store.createTicket({
    customer: 'Demo Customer',
    email: 'demo@example.com',
    subject: 'Duplicate charge on this month’s invoice',
    message: 'My card was charged twice for the same monthly subscription today. Please review the invoice and refund the duplicate payment.',
  });
  const classified = await classifyTicketById(ticket.id);
  assert.equal(classified.category, 'Billing and Payments');
  assert.equal(classified.classificationSource, 'demo');
  assert.equal(classified.classificationStatus, 'complete');
  assert.ok(classified.summary);
  assert.ok(classified.department);

  const firstDraft = generateResponseInDemoMode(classified);
  const secondDraft = generateResponseInDemoMode(classified);
  assert.equal(firstDraft, secondDraft);
  assert.ok(firstDraft.includes(classified.subject));

  const saved = await generateResponseForTicket(ticket.id);
  assert.equal(saved.responseSource, 'demo');
  assert.equal(saved.responseGenerationStatus, 'complete');
  assert.equal(saved.generatedResponse, firstDraft);
  assert.match(saved.generatedResponse, /do not send full card details/i);

  await t.test('human review remains active for high-risk demo tickets', async () => {
    const securityTicket = await store.createTicket({
      customer: 'Demo Customer', email: 'demo@example.com',
      subject: 'Unauthorized account access',
      message: 'I did not authorize a login and believe my account may be compromised.',
    });
    const result = classifyTicketInDemoMode(securityTicket);
    assert.equal(result.humanReviewRequired, true);
    assert.ok(result.humanReviewReason);
  });

  await t.test('normalizes legacy sample categories without replacing ticket records', async () => {
    const legacyPath = join(temporaryDirectory, 'legacy-tickets.json');
    const legacyTickets = [
      { id: 'TKT-2849', customer: 'Maya Chen', subject: 'Charge', status: 'Open', category: 'Billing' },
      { id: 'TKT-REAL', customer: 'Real customer', subject: 'Existing request', status: 'In Progress', category: 'Pending classification' },
    ];
    await writeFile(legacyPath, JSON.stringify(legacyTickets), 'utf8');
    const priorPath = process.env.TICKET_DATA_FILE;
    process.env.TICKET_DATA_FILE = legacyPath;
    try {
      const migratedStore = await import(new URL(`../src/services/ticketStore.js?legacy=${Date.now()}`, import.meta.url));
      const migrated = await migratedStore.getAllTickets();
      assert.equal(migrated.find((item) => item.id === 'TKT-2849').category, 'Billing and Payments');
      assert.equal(migrated.find((item) => item.id === 'TKT-REAL').category, 'Pending');
      assert.equal(migrated.find((item) => item.id === 'TKT-REAL').customer, 'Real customer');
      const persisted = JSON.parse(await readFile(legacyPath, 'utf8'));
      assert.equal(persisted.length, 2);
      assert.equal(persisted.find((item) => item.id === 'TKT-REAL').subject, 'Existing request');
    } finally {
      process.env.TICKET_DATA_FILE = priorPath;
    }
  });
});
