const supportedModes = new Set(['live', 'demo']);
let currentMode = 'live';

export function getAIMode() {
  return currentMode;
}

export function setAIMode(mode) {
  if (!supportedModes.has(mode)) throw new Error('AI mode must be either live or demo.');
  currentMode = mode;
  return currentMode;
}

export function isLiveAIConfigured() {
  return Boolean(process.env.GROQ_API_KEY);
}
