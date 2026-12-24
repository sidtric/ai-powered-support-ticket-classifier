import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { seedTickets } from '../data/seedTickets.js';

const defaultDataFile = fileURLToPath(new URL('../../data/tickets.json', import.meta.url));
const dataFile = process.env.TICKET_DATA_FILE ? resolve(process.env.TICKET_DATA_FILE) : defaultDataFile;
let tickets = [];
let initialization;
let mutationQueue = Promise.resolve();

function normalizeStoredStatus(status) {
  return typeof status === 'string' && status.trim().toLowerCase() === 'in progress' ? 'In Progress' : status;
}

function normalizeStoredCategory(category) {
  const legacyCategories = {
    Billing: 'Billing and Payments',
    Technical: 'Technical Support',
    Account: 'Account and Login',
    Access: 'Account and Login',
    'Feature request': 'Feature Request',
    'Pending classification': 'Pending',
  };
  return legacyCategories[category] || category;
}

async function persist(nextTickets) {
  await mkdir(dirname(dataFile), { recursive: true });
  const temporaryFile = `${dataFile}.${process.pid}.tmp`;
  await writeFile(temporaryFile, `${JSON.stringify(nextTickets, null, 2)}\n`, 'utf8');
  await rename(temporaryFile, dataFile);
}

async function initialize() {
  if (!initialization) {
    initialization = (async () => {
      await mkdir(dirname(dataFile), { recursive: true });
      try {
        const rawData = await readFile(dataFile, 'utf8');
        const storedTickets = JSON.parse(rawData);
        if (!Array.isArray(storedTickets)) throw new Error('Ticket storage must contain a JSON array.');
        tickets = storedTickets.map((ticket) => ({
          ...ticket,
          status: normalizeStoredStatus(ticket.status),
          category: normalizeStoredCategory(ticket.category),
        }));
        if (tickets.some((ticket, index) => ticket.status !== storedTickets[index].status || ticket.category !== storedTickets[index].category)) await persist(tickets);
      } catch (error) {
        if (error.code !== 'ENOENT') throw error;
        tickets = [...seedTickets];
        await persist(tickets);
      }
    })().catch((error) => {
      initialization = undefined;
      throw error;
    });
  }
  await initialization;
}

function mutate(operation) {
  const result = mutationQueue.then(async () => {
    await initialize();
    return operation();
  });
  mutationQueue = result.then(() => undefined, () => undefined);
  return result;
}

export async function getAllTickets() {
  await mutationQueue;
  await initialize();
  return [...tickets].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

export function createTicket(details) {
  return mutate(async () => {
    const ticket = {
      id: `TKT-${randomUUID().toUpperCase()}`,
      customer: details.customer,
      email: details.email,
      subject: details.subject,
      message: details.message,
      status: 'Open',
      createdAt: new Date().toISOString(),
      category: 'Pending',
      priority: 'Pending',
      sentiment: 'Pending',
      summary: null,
      department: null,
      humanReviewRequired: null,
      humanReviewReason: null,
      classificationSource: null,
      classificationStatus: 'pending',
      classificationError: null,
    };
    const nextTickets = [ticket, ...tickets];
    await persist(nextTickets);
    tickets = nextTickets;
    return ticket;
  });
}

export async function getTicketById(id) {
  await mutationQueue;
  await initialize();
  return tickets.find((ticket) => ticket.id === id) ?? null;
}

export function updateTicket(id, changes) {
  return mutate(async () => {
    const ticket = tickets.find((item) => item.id === id);
    if (!ticket) return null;
    const contentChanged = (changes.subject !== undefined && changes.subject !== ticket.subject)
      || (changes.message !== undefined && changes.message !== ticket.message);
    const updatedTicket = {
      ...ticket,
      ...changes,
      ...(contentChanged ? {
        category: 'Pending',
        priority: 'Pending',
        sentiment: 'Pending',
        summary: null,
        department: null,
        humanReviewRequired: null,
        humanReviewReason: null,
        classificationStatus: 'pending',
        classificationError: null,
        classificationSource: null,
        classifiedAt: null,
        generatedResponse: null,
        editedResponse: null,
        responseGenerationStatus: null,
        responseGenerationError: null,
        responseSource: null,
        responseGeneratedAt: null,
        responseEditedAt: null,
      } : {}),
      updatedAt: new Date().toISOString(),
    };
    const nextTickets = tickets.map((item) => item.id === id ? updatedTicket : item);
    await persist(nextTickets);
    tickets = nextTickets;
    return updatedTicket;
  });
}

export function deleteTicket(id) {
  return mutate(async () => {
    const ticket = tickets.find((item) => item.id === id);
    if (!ticket) return null;
    const nextTickets = tickets.filter((item) => item.id !== id);
    await persist(nextTickets);
    tickets = nextTickets;
    return ticket;
  });
}

export const updateTicketStatus = (id, status) => updateTicket(id, { status });

export function updateTicketClassification(id, classification) {
  return mutate(async () => {
    const ticket = tickets.find((item) => item.id === id);
    if (!ticket) return null;
    const updatedTicket = { ...ticket, ...classification };
    const nextTickets = tickets.map((item) => item.id === id ? updatedTicket : item);
    await persist(nextTickets);
    tickets = nextTickets;
    return updatedTicket;
  });
}

export function updateTicketResponse(id, responseFields) {
  return mutate(async () => {
    const ticket = tickets.find((item) => item.id === id);
    if (!ticket) return null;
    const updatedTicket = { ...ticket, ...responseFields };
    const nextTickets = tickets.map((item) => item.id === id ? updatedTicket : item);
    await persist(nextTickets);
    tickets = nextTickets;
    return updatedTicket;
  });
}
