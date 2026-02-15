import { useState } from "react";
import { Card, Btn, Icon, Badge, Modal, EmptyState } from "../common";
import StatusBadge from "./StatusBadge";
import { useAuth } from "../../context/AuthContext";
import { usePermissions } from "../../hooks/usePermissions";
import { approveMeta, rejectMeta, unlockMeta } from "../../hooks/useMeta";
import { DATA_STATUS, TIPO_OPERADOR_LABELS } from "../../utils/constants";
import { formatDate } from "../../utils/formatters";

/**
 * Bandeja de aprobación para supervisores
 * Muestra registros pendientes de aprobación de subordinados
 */
export default function ApprovalInbox({ pendingItems, onUpdateItem, allUsers }) {
  const { currentUser, getRolLabel } = useAuth();
  const permissions = usePermissions(currentUser);
  const [rejectModal, setRejectModal] = useState(null);
  const [rejectReason, setRejectReason] = useState("");

  if (!pendingItems || pendingItems.length === 0) {
    return (
      <Card>
        <EmptyState
          icon="inbox"
          title="Sin pendientes"
          description="No hay registros esperando tu aprobación"
        />
      </Card>
    );
  }

  const handleApprove = (item) => {
    const newStatus = permissions.getNextApprovalStatus();
    if (!newStatus) return;
    const updatedMeta = approveMeta(item._meta, currentUser.id, newStatus);
    onUpdateItem(item.id, { _meta: updatedMeta });
  };

  const handleReject = () => {
    if (!rejectModal) return;
    const updatedMeta = rejectMeta(rejectModal._meta, currentUser.id, rejectReason);
    onUpdateItem(rejectModal.id, { _meta: updatedMeta });
    setRejectModal(null);
    setRejectReason("");
  };

  const handleUnlock = (item) => {
    const updatedMeta = unlockMeta(item._meta, currentUser.id, 2);
    onUpdateItem(item.id, { _meta: updatedMeta });
  };

  const getAuthorName = (authorId) => {
    const user = allUsers?.find(u => u.id === authorId);
    return user?.nombre || "Desconocido";
  };

  const getAuthorRole = (authorRole, authorId) => {
    const user = allUsers?.find(u => u.id === authorId);
    return getRolLabel(authorRole, user?.tipo_operador);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-sm font-bold text-gray-700 flex items-center gap-2">
          <Icon name="inbox" size={18} /> Bandeja de Aprobación
        </h3>
        <Badge color="amber">{pendingItems.length} pendientes</Badge>
      </div>

      {pendingItems.map((item) => (
        <Card key={item.id} className="border-amber-200">
          <div className="flex items-start justify-between mb-2">
            <div>
              <p className="text-sm font-medium text-gray-800">{getAuthorName(item._meta.author_id)}</p>
              <p className="text-xs text-gray-500">{getAuthorRole(item._meta.author_role, item._meta.author_id)}</p>
            </div>
            <StatusBadge status={item._meta.status} />
          </div>

          <div className="text-xs text-gray-500 mb-3">
            <p>{item.tipo || item.label || "Datos"} · {item._meta.submitted_at ? formatDate(item._meta.submitted_at.split("T")[0]) : ""}</p>
          </div>

          <div className="flex gap-2">
            {permissions.canApprove(item._meta) && (
              <Btn onClick={() => handleApprove(item)} variant="success" size="sm" className="flex-1">
                <Icon name="check" size={14} /> Aprobar
              </Btn>
            )}
            {permissions.canReject(item._meta) && (
              <Btn onClick={() => { setRejectModal(item); setRejectReason(""); }} variant="danger" size="sm" className="flex-1">
                <Icon name="x" size={14} /> Rechazar
              </Btn>
            )}
            {permissions.canUnlock(item._meta) && (
              <Btn onClick={() => handleUnlock(item)} variant="ghost" size="sm" title="Desbloquear edición 2h">
                <Icon name="unlock" size={14} />
              </Btn>
            )}
          </div>
        </Card>
      ))}

      <Modal open={!!rejectModal} onClose={() => setRejectModal(null)} title="Rechazar registro">
        <div className="space-y-3">
          <p className="text-sm text-gray-600">El autor podrá editar y reenviar el registro.</p>
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1">Motivo del rechazo</label>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              rows={3}
              placeholder="Explica qué debe corregir..."
              className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-amber-500 resize-none"
            />
          </div>
          <div className="flex gap-2">
            <Btn onClick={handleReject} variant="danger" className="flex-1">Confirmar Rechazo</Btn>
            <Btn onClick={() => setRejectModal(null)} variant="secondary" className="flex-1">Cancelar</Btn>
          </div>
        </div>
      </Modal>
    </div>
  );
}
