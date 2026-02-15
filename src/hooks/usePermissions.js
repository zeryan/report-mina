import { NIVEL_ROL, JERARQUIA, DATA_STATUS, ROLES } from "../utils/constants";

/**
 * Hook para verificar permisos según el rol del usuario
 */
export function usePermissions(currentUser) {
  if (!currentUser) {
    return {
      canEdit: () => false,
      canSubmit: () => false,
      canApprove: () => false,
      canReject: () => false,
      canUnlock: () => false,
      canConfigureFaena: false,
      canManageUsers: false,
      canCreatePlans: false,
      canViewAllData: false,
      canViewSubordinateData: false,
      isSupervisorOf: () => false,
      getSubordinates: () => [],
    };
  }

  const userLevel = NIVEL_ROL[currentUser.rol] || 0;

  /**
   * Verifica si el usuario actual puede editar un registro dado su _meta
   */
  const canEdit = (meta) => {
    if (!meta) return true; // Sin meta = borrador nuevo
    // Solo el autor puede editar, y solo si está en draft o rechazado
    if (meta.author_id !== currentUser.id) return false;
    if (meta.status === DATA_STATUS.DRAFT || meta.status === DATA_STATUS.REJECTED) return true;
    // Si un supervisor desbloqueó temporalmente
    if (meta.edit_unlocked_by && meta.edit_unlocked_until) {
      return new Date() < new Date(meta.edit_unlocked_until);
    }
    return false;
  };

  /**
   * Verifica si el usuario puede enviar (submit) un registro
   */
  const canSubmit = (meta) => {
    if (!meta) return true;
    if (meta.author_id !== currentUser.id) return false;
    return meta.status === DATA_STATUS.DRAFT || meta.status === DATA_STATUS.REJECTED;
  };

  /**
   * Verifica si el usuario actual es supervisor directo del autor
   */
  const isSupervisorOf = (authorRole) => {
    return JERARQUIA[authorRole] === currentUser.rol;
  };

  /**
   * Verifica si el usuario puede aprobar un registro
   */
  const canApprove = (meta) => {
    if (!meta) return false;
    // Solo supervisores directos pueden aprobar
    if (!isSupervisorOf(meta.author_role)) {
      // Superintendente puede aprobar cualquier nivel
      if (currentUser.rol !== ROLES.SUPERINTENDENTE) return false;
    }
    // Solo se pueden aprobar registros en estado "submitted" o aprobados por nivel inferior
    const approvableStates = [DATA_STATUS.SUBMITTED, DATA_STATUS.APPROVED_L2, DATA_STATUS.APPROVED_L3];
    return approvableStates.includes(meta.status);
  };

  /**
   * Verifica si el usuario puede rechazar un registro
   */
  const canReject = (meta) => {
    return canApprove(meta); // Mismas condiciones que aprobar
  };

  /**
   * Verifica si el usuario puede desbloquear edición de un registro
   */
  const canUnlock = (meta) => {
    if (!meta) return false;
    // Solo supervisores con nivel mayor al del autor
    const authorLevel = NIVEL_ROL[meta.author_role] || 0;
    return userLevel > authorLevel && meta.status !== DATA_STATUS.DRAFT;
  };

  /**
   * Obtiene subordinados directos del usuario de una lista de usuarios
   */
  const getSubordinates = (allUsers) => {
    return allUsers.filter(u => u.supervisor_id === currentUser.id && u.activo);
  };

  /**
   * Determina el siguiente estado tras aprobación según el rol del aprobador
   */
  const getNextApprovalStatus = () => {
    switch (currentUser.rol) {
      case ROLES.JEFE_TURNO: return DATA_STATUS.APPROVED_L2;
      case ROLES.INGENIERO: return DATA_STATUS.APPROVED_L3;
      case ROLES.SUPERINTENDENTE: return DATA_STATUS.FINAL;
      default: return null;
    }
  };

  return {
    canEdit,
    canSubmit,
    canApprove,
    canReject,
    canUnlock,
    isSupervisorOf,
    getSubordinates,
    getNextApprovalStatus,
    canConfigureFaena: userLevel >= NIVEL_ROL[ROLES.INGENIERO],
    canManageUsers: currentUser.rol === ROLES.SUPERINTENDENTE,
    canCreatePlans: currentUser.rol === ROLES.INGENIERO,
    canViewAllData: userLevel >= NIVEL_ROL[ROLES.INGENIERO],
    canViewSubordinateData: userLevel >= NIVEL_ROL[ROLES.JEFE_TURNO],
    userLevel,
  };
}
