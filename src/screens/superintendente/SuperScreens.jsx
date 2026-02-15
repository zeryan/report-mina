import { useState } from "react";
import { Card, Input, Select, Btn, Icon, Badge, EmptyState, Modal } from "../../components/common";
import ApprovalInbox from "../../components/approval/ApprovalInbox";
import { formatCLP, genId } from "../../utils/formatters";
import { ROLES, TIPOS_OPERADOR, TIPO_OPERADOR_LABELS, DATA_STATUS, METODO_DISTRIBUCION_LABELS } from "../../utils/constants";
import { getDiasHabiles } from "../../utils/distribution";

// ===================== DASHBOARD SUPERINTENDENTE =====================
export function SuperDashboard({ config, calculos, planes, operatorData, allUsers }) {
  const totalIngresos = calculos?.totalIngresos || 0;
  const totalCostos = calculos?.totalCostos || 0;
  const resultadoDia = calculos?.resultadoDia || 0;
  const usuariosActivos = (allUsers || []).filter(u => u.activo).length;
  const planesActivos = (planes || []).filter(p => p.estado === "activo").length;

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-bold text-gray-800">Dashboard General</h2>
      <p className="text-sm text-gray-500">{config.nombre_faena}</p>

      <Card className={`text-center ${resultadoDia >= 0 ? "border-emerald-200 bg-emerald-50/50" : "border-red-200 bg-red-50/50"}`}>
        <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Resultado del Día</p>
        <p className={`text-3xl font-bold ${resultadoDia >= 0 ? "text-emerald-600" : "text-red-600"}`}>{formatCLP(resultadoDia)}</p>
      </Card>

      <div className="grid grid-cols-2 gap-3">
        <Card><p className="text-xs text-gray-500">Ingresos</p><p className="text-lg font-bold text-emerald-600">{formatCLP(totalIngresos)}</p></Card>
        <Card><p className="text-xs text-gray-500">Costos</p><p className="text-lg font-bold text-red-600">{formatCLP(totalCostos)}</p></Card>
        <Card><p className="text-xs text-gray-500">Usuarios Activos</p><p className="text-lg font-bold text-blue-600">{usuariosActivos}</p></Card>
        <Card><p className="text-xs text-gray-500">Planes Activos</p><p className="text-lg font-bold text-purple-600">{planesActivos}</p></Card>
      </div>

      <Card>
        <p className="text-sm font-medium text-gray-700 mb-2">Producción por Punto</p>
        {config.puntos_explotacion.map(punto => {
          const m = calculos?.margenesPorPunto?.[punto.id] || { ingreso: 0, costo: 0, margen: 0 };
          return (
            <div key={punto.id} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
              <div>
                <p className="text-sm font-medium text-gray-700">{punto.nombre}</p>
                <p className="text-xs text-gray-400">{punto.sector}</p>
              </div>
              <Badge color={m.margen > 0 ? "green" : m.margen < 0 ? "red" : "gray"}>{formatCLP(m.margen)}</Badge>
            </div>
          );
        })}
      </Card>
    </div>
  );
}

// ===================== APROBACIÓN SUPERINTENDENTE =====================
export function SuperApproval({ ingenieroData, onUpdateItem, allUsers }) {
  const pendingItems = (ingenieroData || []).filter(d =>
    d._meta && (d._meta.status === DATA_STATUS.APPROVED_L3)
  );

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-bold text-gray-800">Aprobaciones Finales</h2>
      <ApprovalInbox pendingItems={pendingItems} onUpdateItem={onUpdateItem} allUsers={allUsers} />
    </div>
  );
}

// ===================== GESTIÓN DE USUARIOS =====================
export function SuperUsuarios({ usuarios, onUpdateUsuarios, showToast }) {
  const [editUser, setEditUser] = useState(null);

  const rolOptions = [
    { value: ROLES.OPERADOR, label: "Operador" },
    { value: ROLES.JEFE_TURNO, label: "Jefe de Turno" },
    { value: ROLES.INGENIERO, label: "Ingeniero" },
    { value: ROLES.SUPERINTENDENTE, label: "Superintendente" },
  ];

  const tipoOptions = Object.entries(TIPO_OPERADOR_LABELS).map(([v, l]) => ({ value: v, label: l }));

  const supervisorOptions = (usuarios || [])
    .filter(u => u.activo)
    .map(u => ({ value: u.id, label: `${u.nombre} (${u.rol})` }));

  const addUser = () => {
    const newUser = {
      id: genId(),
      nombre: "",
      rol: ROLES.OPERADOR,
      tipo_operador: TIPOS_OPERADOR.PERFORISTA,
      supervisor_id: "",
      activo: true,
      pin: Math.floor(1000 + Math.random() * 9000).toString()
    };
    setEditUser(newUser);
  };

  const saveUser = () => {
    if (!editUser.nombre.trim()) return;
    const existing = (usuarios || []).find(u => u.id === editUser.id);
    let updated;
    if (existing) {
      updated = usuarios.map(u => u.id === editUser.id ? editUser : u);
    } else {
      updated = [...(usuarios || []), editUser];
    }
    onUpdateUsuarios(updated);
    setEditUser(null);
    showToast("Usuario guardado");
  };

  const toggleActive = (userId) => {
    const updated = usuarios.map(u => u.id === userId ? { ...u, activo: !u.activo } : u);
    onUpdateUsuarios(updated);
  };

  const grouped = {};
  (usuarios || []).forEach(u => {
    if (!grouped[u.rol]) grouped[u.rol] = [];
    grouped[u.rol].push(u);
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-gray-800">Usuarios</h2>
        <Btn onClick={addUser} variant="primary" size="sm"><Icon name="plus" size={14} /> Agregar</Btn>
      </div>

      {[ROLES.SUPERINTENDENTE, ROLES.INGENIERO, ROLES.JEFE_TURNO, ROLES.OPERADOR].map(rol => {
        const users = grouped[rol];
        if (!users || users.length === 0) return null;
        return (
          <div key={rol}>
            <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">
              {rol === ROLES.SUPERINTENDENTE ? "Superintendentes" : rol === ROLES.INGENIERO ? "Ingenieros" : rol === ROLES.JEFE_TURNO ? "Jefes de Turno" : "Operadores"}
            </p>
            {users.map(u => (
              <Card key={u.id} className={`mb-2 ${!u.activo ? "opacity-50" : ""}`}>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-800">{u.nombre}</p>
                    <p className="text-xs text-gray-400">
                      {u.rol === ROLES.OPERADOR ? TIPO_OPERADOR_LABELS[u.tipo_operador] : ""}
                      {u.pin ? ` · PIN: ${u.pin}` : ""}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => setEditUser({ ...u })} className="text-gray-400 hover:text-gray-600"><Icon name="settings" size={16} /></button>
                    <button onClick={() => toggleActive(u.id)}
                      className={u.activo ? "text-emerald-500" : "text-red-400"}>
                      <Icon name={u.activo ? "check" : "x"} size={16} />
                    </button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        );
      })}

      <Modal open={!!editUser} onClose={() => setEditUser(null)} title={editUser?.id ? "Editar Usuario" : "Nuevo Usuario"}>
        {editUser && (
          <div className="space-y-3">
            <Input label="Nombre" value={editUser.nombre} onChange={v => setEditUser(prev => ({ ...prev, nombre: v }))} placeholder="Nombre completo" />
            <Select label="Rol" value={editUser.rol} onChange={v => setEditUser(prev => ({ ...prev, rol: v }))} options={rolOptions} />
            {editUser.rol === ROLES.OPERADOR && (
              <Select label="Tipo de operador" value={editUser.tipo_operador} onChange={v => setEditUser(prev => ({ ...prev, tipo_operador: v }))} options={tipoOptions} />
            )}
            <Select label="Supervisor" value={editUser.supervisor_id} onChange={v => setEditUser(prev => ({ ...prev, supervisor_id: v }))} options={supervisorOptions} placeholder="Sin supervisor" />
            <Input label="PIN (4 dígitos)" value={editUser.pin} onChange={v => setEditUser(prev => ({ ...prev, pin: v }))} placeholder="1234" />
            <div className="flex gap-2">
              <Btn onClick={saveUser} variant="primary" className="flex-1"><Icon name="save" size={14} /> Guardar</Btn>
              <Btn onClick={() => setEditUser(null)} variant="secondary" className="flex-1">Cancelar</Btn>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

// ===================== VISTA DE PLANES (solo lectura) =====================
export function SuperPlanes({ config, planes }) {
  return (
    <div className="space-y-4">
      <h2 className="text-lg font-bold text-gray-800">Planes de Explotación</h2>
      {(!planes || planes.length === 0) ? (
        <EmptyState icon="plan" title="Sin planes" description="El ingeniero aún no ha creado planes de explotación" />
      ) : planes.map(plan => {
        const punto = config.puntos_explotacion.find(p => p.id === plan.punto_explotacion_id);
        const dias = getDiasHabiles(plan.periodo.inicio, plan.periodo.fin);
        return (
          <Card key={plan.id}>
            <div className="flex items-start justify-between mb-2">
              <div>
                <p className="text-sm font-bold text-gray-800">{punto?.nombre || "?"}</p>
                <p className="text-xs text-gray-500">{plan.periodo.inicio} → {plan.periodo.fin}</p>
              </div>
              <Badge color={plan.estado === "activo" ? "green" : "amber"}>{plan.estado}</Badge>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div><p className="text-gray-500">Tonelaje</p><p className="font-bold">{plan.tonelaje_total.toLocaleString()}</p></div>
              <div><p className="text-gray-500">Método</p><p className="font-bold">{METODO_DISTRIBUCION_LABELS[plan.metodo_distribucion]}</p></div>
              <div><p className="text-gray-500">Días</p><p className="font-bold">{dias.length}</p></div>
            </div>
          </Card>
        );
      })}
    </div>
  );
}
