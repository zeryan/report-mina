import { useState } from "react";
import { Card, Input, Select, Btn, Icon, Badge, EmptyState } from "../../components/common";
import StatusBadge from "../../components/approval/StatusBadge";
import { formatCLP, genId, today } from "../../utils/formatters";
import { DATA_STATUS } from "../../utils/constants";
import { createMeta, submitMeta } from "../../hooks/useMeta";
import { usePermissions } from "../../hooks/usePermissions";

/**
 * Pantalla genérica de operador
 * Se adapta según tipo_operador del usuario
 */
export default function OperatorScreen({ currentUser, config, operatorData, onSave, onSubmit, showToast }) {
  const permissions = usePermissions(currentUser);
  const meta = operatorData?._meta;
  const isEditable = !meta || permissions.canEdit(meta);
  const canSubmitData = !meta || permissions.canSubmit(meta);
  const fechaHoy = today();

  // Estado local del formulario
  const getInitialData = () => {
    if (operatorData?.datos) return operatorData.datos;
    return getDefaultData(currentUser.tipo_operador);
  };

  const [formData, setFormData] = useState(getInitialData);
  const update = (field, val) => setFormData(prev => ({ ...prev, [field]: val }));

  const handleSave = () => {
    const record = {
      id: operatorData?.id || genId(),
      fecha: fechaHoy,
      autor_id: currentUser.id,
      tipo: currentUser.tipo_operador,
      datos: formData,
      _meta: meta || createMeta(currentUser.id, currentUser.rol)
    };
    onSave(record);
    showToast("Datos guardados");
  };

  const handleSubmit = () => {
    const record = {
      id: operatorData?.id || genId(),
      fecha: fechaHoy,
      autor_id: currentUser.id,
      tipo: currentUser.tipo_operador,
      datos: formData,
      _meta: submitMeta(meta || createMeta(currentUser.id, currentUser.rol))
    };
    onSubmit(record);
    showToast("Datos enviados para aprobación");
  };

  const statusInfo = meta ? (
    <div className="flex items-center gap-2 mb-4">
      <StatusBadge status={meta.status} />
      {meta.status === DATA_STATUS.REJECTED && meta.rejection_reason && (
        <p className="text-xs text-red-500 flex-1">Motivo: {meta.rejection_reason}</p>
      )}
    </div>
  ) : null;

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-bold text-gray-800">Mi Reporte Diario</h2>
      <p className="text-xs text-gray-500">{new Date(fechaHoy + "T12:00:00").toLocaleDateString("es-CL", { weekday: "long", day: "numeric", month: "long" })}</p>

      {statusInfo}

      {!isEditable && (
        <Card className="border-amber-300 bg-amber-50/50">
          <div className="flex items-center gap-2 text-amber-700">
            <Icon name="lock" size={16} />
            <span className="text-sm">Datos enviados — esperando aprobación</span>
          </div>
        </Card>
      )}

      <OperatorForm
        tipo={currentUser.tipo_operador}
        data={formData}
        update={update}
        disabled={!isEditable}
        config={config}
      />

      <div className="flex gap-2">
        <Btn onClick={handleSave} variant="secondary" className="flex-1" disabled={!isEditable}>
          <Icon name="save" size={16} /> Guardar
        </Btn>
        <Btn onClick={handleSubmit} variant="primary" className="flex-1" disabled={!canSubmitData}>
          <Icon name="send" size={16} /> Enviar
        </Btn>
      </div>
    </div>
  );
}

// ===================== FORMULARIOS POR TIPO =====================

function OperatorForm({ tipo, data, update, disabled, config }) {
  switch (tipo) {
    case "perforista": return <PerforForm data={data} update={update} disabled={disabled} config={config} />;
    case "operador_cargador": return <CargadorForm data={data} update={update} disabled={disabled} config={config} />;
    case "operador_dumper": return <DumperForm data={data} update={update} disabled={disabled} config={config} />;
    case "mecanico": return <MecanicoForm data={data} update={update} disabled={disabled} config={config} />;
    case "bodeguero": return <BodegueroForm data={data} update={update} disabled={disabled} config={config} />;
    case "cocinero": return <CocineroForm data={data} update={update} disabled={disabled} />;
    case "capataz": return <CapatazForm data={data} update={update} disabled={disabled} />;
    default: return <Card><p className="text-sm text-gray-400">Tipo de operador no reconocido</p></Card>;
  }
}

function getDefaultData(tipo) {
  switch (tipo) {
    case "perforista": return { metros_perforados: 0, diametro_mm: 76, tipo_roca: "", tiros_cargados: 0, punto_id: "", horas_trabajo: 0, observaciones: "" };
    case "operador_cargador": return { viajes: 0, m3_por_viaje: 0, punto_origen: "", punto_destino: "", horas_trabajo: 0, maquina_id: "", observaciones: "" };
    case "operador_dumper": return { viajes: 0, tonelaje_total: 0, ruta: "", distancia_km: 0, horas_trabajo: 0, maquina_id: "", observaciones: "" };
    case "mecanico": return { maquina_id: "", tipo_mantencion: "preventiva", descripcion: "", horas_trabajo: 0, repuestos: [], observaciones: "" };
    case "bodeguero": return { movimientos: [], stock_explosivos: [], observaciones: "" };
    case "cocinero": return { raciones_servidas: 0, menu_dia: "", insumos_usados: "", observaciones: "" };
    case "capataz": return { tareas_asignadas: "", novedades: "", avance_general: "", observaciones: "" };
    default: return {};
  }
}

// ── Perforista ──
function PerforForm({ data, update, disabled, config }) {
  const puntos = (config.puntos_explotacion || []).map(p => ({ value: p.id, label: p.nombre }));
  return (
    <Card>
      <p className="text-sm font-bold text-gray-700 mb-3">Perforación</p>
      <Select label="Punto de explotación" value={data.punto_id} onChange={v => update("punto_id", v)} options={puntos} placeholder="Seleccionar" disabled={disabled} />
      <div className="grid grid-cols-2 gap-2">
        <Input label="Metros perforados" type="number" value={data.metros_perforados || ""} onChange={v => update("metros_perforados", v)} min={0} disabled={disabled} />
        <Input label="Tiros cargados" type="number" value={data.tiros_cargados || ""} onChange={v => update("tiros_cargados", v)} min={0} disabled={disabled} />
        <Select label="Diámetro" value={data.diametro_mm} onChange={v => update("diametro_mm", Number(v))} disabled={disabled}
          options={[{ value: 51, label: '2"' }, { value: 64, label: '2.5"' }, { value: 76, label: '3"' }, { value: 89, label: '3.5"' }, { value: 102, label: '4"' }]} />
        <Input label="Horas trabajo" type="number" value={data.horas_trabajo || ""} onChange={v => update("horas_trabajo", v)} min={0} step={0.5} disabled={disabled} />
      </div>
      <Input label="Tipo de roca" value={data.tipo_roca} onChange={v => update("tipo_roca", v)} placeholder="Ej: andesita, granito" disabled={disabled} />
      <Input label="Observaciones" value={data.observaciones} onChange={v => update("observaciones", v)} placeholder="Novedades del día" disabled={disabled} />
    </Card>
  );
}

// ── Operador Cargador ──
function CargadorForm({ data, update, disabled, config }) {
  const puntos = (config.puntos_explotacion || []).map(p => ({ value: p.id, label: p.nombre }));
  const maquinas = (config.maquinarias || []).filter(m => m.tipo === "cargador").map(m => ({ value: m.id, label: `${m.marca} ${m.modelo}` }));
  return (
    <Card>
      <p className="text-sm font-bold text-gray-700 mb-3">Carguío</p>
      <Select label="Máquina" value={data.maquina_id} onChange={v => update("maquina_id", v)} options={maquinas} placeholder="Seleccionar" disabled={disabled} />
      <div className="grid grid-cols-2 gap-2">
        <Select label="Punto origen" value={data.punto_origen} onChange={v => update("punto_origen", v)} options={puntos} placeholder="Origen" disabled={disabled} />
        <Select label="Punto destino" value={data.punto_destino} onChange={v => update("punto_destino", v)} options={puntos} placeholder="Destino" disabled={disabled} />
        <Input label="N° viajes" type="number" value={data.viajes || ""} onChange={v => update("viajes", v)} min={0} disabled={disabled} />
        <Input label="m³/viaje" type="number" value={data.m3_por_viaje || ""} onChange={v => update("m3_por_viaje", v)} min={0} step={0.1} disabled={disabled} />
        <Input label="Horas trabajo" type="number" value={data.horas_trabajo || ""} onChange={v => update("horas_trabajo", v)} min={0} step={0.5} disabled={disabled} />
      </div>
      <Input label="Observaciones" value={data.observaciones} onChange={v => update("observaciones", v)} disabled={disabled} />
    </Card>
  );
}

// ── Operador Dumper ──
function DumperForm({ data, update, disabled, config }) {
  const maquinas = (config.maquinarias || []).filter(m => m.tipo === "dumper").map(m => ({ value: m.id, label: `${m.marca} ${m.modelo}` }));
  return (
    <Card>
      <p className="text-sm font-bold text-gray-700 mb-3">Transporte</p>
      <Select label="Máquina" value={data.maquina_id} onChange={v => update("maquina_id", v)} options={maquinas} placeholder="Seleccionar" disabled={disabled} />
      <div className="grid grid-cols-2 gap-2">
        <Input label="N° viajes" type="number" value={data.viajes || ""} onChange={v => update("viajes", v)} min={0} disabled={disabled} />
        <Input label="Tonelaje total" type="number" value={data.tonelaje_total || ""} onChange={v => update("tonelaje_total", v)} min={0} disabled={disabled} />
        <Input label="Distancia (km)" type="number" value={data.distancia_km || ""} onChange={v => update("distancia_km", v)} min={0} step={0.1} disabled={disabled} />
        <Input label="Horas trabajo" type="number" value={data.horas_trabajo || ""} onChange={v => update("horas_trabajo", v)} min={0} step={0.5} disabled={disabled} />
      </div>
      <Input label="Ruta" value={data.ruta} onChange={v => update("ruta", v)} placeholder="Ej: Punto Norte → Acopio" disabled={disabled} />
      <Input label="Observaciones" value={data.observaciones} onChange={v => update("observaciones", v)} disabled={disabled} />
    </Card>
  );
}

// ── Mecánico ──
function MecanicoForm({ data, update, disabled, config }) {
  const maquinas = (config.maquinarias || []).map(m => ({ value: m.id, label: `${m.marca} ${m.modelo} (${m.tipo})` }));
  return (
    <Card>
      <p className="text-sm font-bold text-gray-700 mb-3">Mantención</p>
      <Select label="Máquina" value={data.maquina_id} onChange={v => update("maquina_id", v)} options={maquinas} placeholder="Seleccionar" disabled={disabled} />
      <Select label="Tipo mantención" value={data.tipo_mantencion} onChange={v => update("tipo_mantencion", v)} disabled={disabled}
        options={[{ value: "preventiva", label: "Preventiva" }, { value: "correctiva", label: "Correctiva" }, { value: "emergencia", label: "Emergencia" }]} />
      <Input label="Descripción del trabajo" value={data.descripcion} onChange={v => update("descripcion", v)} placeholder="Detalle de la mantención" disabled={disabled} />
      <Input label="Horas trabajo" type="number" value={data.horas_trabajo || ""} onChange={v => update("horas_trabajo", v)} min={0} step={0.5} disabled={disabled} />
      <Input label="Repuestos utilizados" value={data.repuestos_texto || ""} onChange={v => update("repuestos_texto", v)} placeholder="Ej: filtro aceite, correa" disabled={disabled} />
      <Input label="Observaciones" value={data.observaciones} onChange={v => update("observaciones", v)} disabled={disabled} />
    </Card>
  );
}

// ── Bodeguero ──
function BodegueroForm({ data, update, disabled, config }) {
  const addMovimiento = () => {
    const movs = [...(data.movimientos || [])];
    movs.push({ id: genId(), tipo: "entrada", item: "", cantidad: 0, unidad: "kg" });
    update("movimientos", movs);
  };
  const updateMov = (id, field, val) => {
    update("movimientos", (data.movimientos || []).map(m => m.id === id ? { ...m, [field]: val } : m));
  };
  const removeMov = (id) => {
    update("movimientos", (data.movimientos || []).filter(m => m.id !== id));
  };

  return (
    <Card>
      <p className="text-sm font-bold text-gray-700 mb-3">Bodega — Movimientos</p>
      {(data.movimientos || []).map(m => (
        <div key={m.id} className="flex items-end gap-2 mb-2 p-2 bg-gray-50 rounded-lg">
          <Select label="Tipo" value={m.tipo} onChange={v => updateMov(m.id, "tipo", v)} disabled={disabled}
            options={[{ value: "entrada", label: "Entrada" }, { value: "salida", label: "Salida" }]} />
          <Input label="Item" value={m.item} onChange={v => updateMov(m.id, "item", v)} disabled={disabled} className="flex-1" />
          <Input label="Cant." type="number" value={m.cantidad || ""} onChange={v => updateMov(m.id, "cantidad", v)} min={0} disabled={disabled} className="w-20" />
          {!disabled && <button onClick={() => removeMov(m.id)} className="text-red-400 hover:text-red-600 mb-3"><Icon name="trash" size={16} /></button>}
        </div>
      ))}
      {!disabled && <Btn onClick={addMovimiento} variant="secondary" size="sm" className="w-full"><Icon name="plus" size={14} /> Agregar Movimiento</Btn>}
      <Input label="Observaciones" value={data.observaciones} onChange={v => update("observaciones", v)} disabled={disabled} className="mt-3" />
    </Card>
  );
}

// ── Cocinero ──
function CocineroForm({ data, update, disabled }) {
  return (
    <Card>
      <p className="text-sm font-bold text-gray-700 mb-3">Cocina</p>
      <Input label="Raciones servidas" type="number" value={data.raciones_servidas || ""} onChange={v => update("raciones_servidas", v)} min={0} disabled={disabled} />
      <Input label="Menú del día" value={data.menu_dia} onChange={v => update("menu_dia", v)} placeholder="Ej: Cazuela, arroz con pollo" disabled={disabled} />
      <Input label="Insumos utilizados" value={data.insumos_usados} onChange={v => update("insumos_usados", v)} placeholder="Ej: 5kg arroz, 3kg pollo" disabled={disabled} />
      <Input label="Observaciones" value={data.observaciones} onChange={v => update("observaciones", v)} disabled={disabled} />
    </Card>
  );
}

// ── Capataz ──
function CapatazForm({ data, update, disabled }) {
  return (
    <Card>
      <p className="text-sm font-bold text-gray-700 mb-3">Capataz — Reporte</p>
      <div>
        <label className="block text-sm font-medium text-gray-600 mb-1">Tareas asignadas</label>
        <textarea value={data.tareas_asignadas || ""} onChange={e => update("tareas_asignadas", e.target.value)} disabled={disabled} rows={3}
          className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg text-sm resize-none disabled:opacity-50" placeholder="Describe las tareas asignadas hoy" />
      </div>
      <div className="mt-3">
        <label className="block text-sm font-medium text-gray-600 mb-1">Novedades</label>
        <textarea value={data.novedades || ""} onChange={e => update("novedades", e.target.value)} disabled={disabled} rows={2}
          className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg text-sm resize-none disabled:opacity-50" placeholder="Incidentes, novedades" />
      </div>
      <Input label="Avance general" value={data.avance_general} onChange={v => update("avance_general", v)} placeholder="Ej: 80% completado" disabled={disabled} />
      <Input label="Observaciones" value={data.observaciones} onChange={v => update("observaciones", v)} disabled={disabled} />
    </Card>
  );
}
