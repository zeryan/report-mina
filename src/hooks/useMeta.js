import { DATA_STATUS } from "../utils/constants";

/**
 * Crea un objeto _meta para un nuevo registro
 */
export function createMeta(authorId, authorRole) {
  return {
    author_id: authorId,
    author_role: authorRole,
    status: DATA_STATUS.DRAFT,
    submitted_at: null,
    approved_by: null,
    approved_at: null,
    rejection_reason: null,
    edit_unlocked_by: null,
    edit_unlocked_until: null,
    history: [
      { action: "create", by: authorId, at: new Date().toISOString(), note: "" }
    ]
  };
}

/**
 * Envía un registro (cambia a submitted)
 */
export function submitMeta(meta) {
  const now = new Date().toISOString();
  return {
    ...meta,
    status: DATA_STATUS.SUBMITTED,
    submitted_at: now,
    edit_unlocked_by: null,
    edit_unlocked_until: null,
    history: [...meta.history, { action: "submit", by: meta.author_id, at: now, note: "" }]
  };
}

/**
 * Aprueba un registro
 */
export function approveMeta(meta, approverUserId, newStatus) {
  const now = new Date().toISOString();
  return {
    ...meta,
    status: newStatus,
    approved_by: approverUserId,
    approved_at: now,
    rejection_reason: null,
    history: [...meta.history, { action: "approve", by: approverUserId, at: now, note: `→ ${newStatus}` }]
  };
}

/**
 * Rechaza un registro (vuelve a draft)
 */
export function rejectMeta(meta, rejectorUserId, reason = "") {
  const now = new Date().toISOString();
  return {
    ...meta,
    status: DATA_STATUS.REJECTED,
    rejection_reason: reason,
    approved_by: null,
    approved_at: null,
    history: [...meta.history, { action: "reject", by: rejectorUserId, at: now, note: reason }]
  };
}

/**
 * Desbloquea edición temporal (2 horas por defecto)
 */
export function unlockMeta(meta, supervisorId, hoursToUnlock = 2) {
  const now = new Date();
  const until = new Date(now.getTime() + hoursToUnlock * 60 * 60 * 1000);
  return {
    ...meta,
    edit_unlocked_by: supervisorId,
    edit_unlocked_until: until.toISOString(),
    history: [...meta.history, { action: "unlock", by: supervisorId, at: now.toISOString(), note: `${hoursToUnlock}h` }]
  };
}

/**
 * Verifica si la edición está desbloqueada
 */
export function isEditUnlocked(meta) {
  if (!meta?.edit_unlocked_by || !meta?.edit_unlocked_until) return false;
  return new Date() < new Date(meta.edit_unlocked_until);
}
