// AI layer — wired up in phase 5. Until then every stage runs in manual mode.

export function aiReady() {
  return false;
}

export async function ensureAiAllowed() {
  return false;
}

export async function extractSteps() {
  throw new Error("ai_not_configured");
}

export async function scoreItems() {
  throw new Error("ai_not_configured");
}
