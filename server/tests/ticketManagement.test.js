import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const temporaryDirectory = await mkdtemp(join(tmpdir(), 'email-support-ticket-tests-'));
const storagePath = join(temporaryDirectory, 'tickets.json');
await writeFile(storagePath, '[]\n', 'utf8');
process.env.TICKET_DATA_FILE = storagePath;
delete process.env.GROQ_API_KEY;

const store = await import('../src/services/ticketStore.js');
const { validateTicketDetails, validateTicketUpdate } = await import('../src/services/ticketValidation.js');

function aiTicketFields(overrides = {}) {
  return {
    category: 'Technical Support',
    priority: 'High',
    sentiment: 'Negative',
    summary: 'A saved classification summary.',
    department: 'Technical Support',
    humanReviewRequired: false,
    humanReviewReason: null,
    classificationStatus: 'complete',
    classificationError: null,
    ...overrides,
  };
}

function aiResponseFields(overrides = {}) {
  return {
    generatedResponse: 'Existing generated draft fixture.',
    editedResponse: 'Existing edited draft fixture.',
    responseGenerationStatus: 'complete',
    responseGenerationError: null,
    responseGeneratedAt: '2026-01-01T00:00:00.000Z',
    responseEditedAt: null,
    ...overrides,
  };
}

test('ticket management validation and persistent storage', async (t) => {
  t.after(() => rm(temporaryDirectory, { recursive: true, force: true }));

  const validDetails = {
    customer: ' Jordan Lee ',
    email: ' jordan@example.com ',
    subject: ' Unable to sync notes ',
    message: ' The notes stopped syncing after I signed in today. ',
  };
  const validated = validateTicketDetails(validDetails);
  assert.deepEqual(validated.errors, {});
  let ticket = await store.createTicket(validated.details);
  let ticketId = ticket.id;

  await t.test('creates a ticket with valid data', async () => {
    assert.match(ticket.id, /^TKT-/);
    assert.equal(ticket.customer, 'Jordan Lee');
    assert.equal(ticket.email, 'jordan@example.com');
    assert.equal(ticket.subject, 'Unable to sync notes');
    assert.equal(ticket.message, 'The notes stopped syncing after I signed in today.');
    assert.equal(ticket.status, 'Open');
  });

  await t.test('rejects missing and invalid required fields', async () => {
    const invalidDetails = [
      {},
      { ...validDetails, customer: '   ' },
      { ...validDetails, email: 'not-an-email' },
      { ...validDetails, subject: '   ' },
      { ...validDetails, message: '   ' },
    ];
    for (const details of invalidDetails) {
      assert.ok(Object.keys(validateTicketDetails(details).errors).length > 0);
    }
    const invalidPatch = validateTicketUpdate({ subject: 'Updated subject', email: 'bad-address' });
    assert.ok(invalidPatch.errors.email);
    assert.equal((await store.getAllTickets()).length, 1);
  });

  await t.test('edits ticket fields and persists them', async () => {
    const update = validateTicketUpdate({
      subject: 'Updated sync issue',
      email: 'jordan.lee@example.com',
      message: 'Sync has stopped on both of my devices.',
    });
    assert.deepEqual(update.errors, {});
    ticket = await store.updateTicket(ticketId, update.changes);
    assert.equal(ticket.subject, 'Updated sync issue');
    assert.equal(ticket.email, 'jordan.lee@example.com');
    assert.equal((await store.getTicketById(ticketId)).message, 'Sync has stopped on both of my devices.');
  });

  await t.test('clears stale AI classification and drafts when subject or message changes', async () => {
    await store.updateTicketClassification(ticketId, aiTicketFields());
    await store.updateTicketResponse(ticketId, aiResponseFields());
    const update = validateTicketUpdate({
      subject: 'A different request',
      email: 'jordan.lee@example.com',
      message: 'I cannot access my account after changing my password.',
    });
    ticket = await store.updateTicket(ticketId, update.changes);
    assert.equal(ticket.classificationStatus, 'pending');
    assert.equal(ticket.category, 'Pending');
    assert.equal(ticket.priority, 'Pending');
    assert.equal(ticket.sentiment, 'Pending');
    assert.equal(ticket.summary, null);
    assert.equal(ticket.department, null);
    assert.equal(ticket.humanReviewRequired, null);
    assert.equal(ticket.generatedResponse, null);
    assert.equal(ticket.editedResponse, null);
    assert.equal(ticket.responseGenerationStatus, null);
  });

  await t.test('preserves AI results when only the customer email changes', async () => {
    await store.updateTicketClassification(ticketId, aiTicketFields());
    await store.updateTicketResponse(ticketId, aiResponseFields());
    const update = validateTicketUpdate({
      subject: ticket.subject,
      email: 'new-address@example.com',
      message: ticket.message,
    });
    ticket = await store.updateTicket(ticketId, update.changes);
    assert.equal(ticket.email, 'new-address@example.com');
    assert.equal(ticket.classificationStatus, 'complete');
    assert.equal(ticket.summary, 'A saved classification summary.');
    assert.equal(ticket.generatedResponse, 'Existing generated draft fixture.');
    assert.equal(ticket.editedResponse, 'Existing edited draft fixture.');
  });

  await t.test('accepts only Open, In Progress, and Resolved status values', async () => {
    for (const status of ['Open', 'In Progress', 'Resolved']) {
      const update = validateTicketUpdate({ status });
      assert.deepEqual(update.errors, {});
      ticket = await store.updateTicket(ticketId, update.changes);
      assert.equal(ticket.status, status);
    }
    for (const status of ['In progress', 'Closed', '']) {
      assert.ok(validateTicketUpdate({ status }).errors.status);
    }
    assert.equal((await store.getTicketById(ticketId)).status, 'Resolved');
  });

  await t.test('data persists after reinitializing the storage module', async () => {
    const reinitializedStore = await import(new URL(`../src/services/ticketStore.js?restart=${Date.now()}`, import.meta.url));
    const restored = await reinitializedStore.getTicketById(ticketId);
    assert.equal(restored.email, 'new-address@example.com');
    assert.equal(restored.status, 'Resolved');
    assert.equal(restored.summary, 'A saved classification summary.');
    assert.equal(restored.generatedResponse, 'Existing generated draft fixture.');
  });

  await t.test('deletes the ticket permanently from persistent storage', async () => {
    assert.equal((await store.deleteTicket(ticketId)).id, ticketId);
    assert.equal(await store.getTicketById(ticketId), null);
    const persisted = JSON.parse(await readFile(storagePath, 'utf8'));
    assert.equal(persisted.some((item) => item.id === ticketId), false);
    const afterDelete = await import(new URL(`../src/services/ticketStore.js?deleted=${Date.now()}`, import.meta.url));
    assert.equal(await afterDelete.getTicketById(ticketId), null);
  });
});
