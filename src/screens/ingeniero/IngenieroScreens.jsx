import { useState, useMemo } from "react";
import { Card, Input, Select, Btn, Icon, Badge, TabBar, EmptyState, Modal } from "../../components/common";
import ApprovalInbox from "../../components/approval/ApprovalInbox";
import { formatCLP, genId, formatDate } from "../../utils/formatters";
import { METODOS_DISTRIBUCION, METODO_DISTRIBUCION_LABELS, DATA_STATUS } from "../../utils/constants";
import { distribucionLineal, distribucionCurvaS, distribucionManualInicial, validarDistribucionManual, datosGrafico, getDiasHabiles } from "../../utils/distribution";
import { createMeta, submitMeta } from "../../hooks/useMeta";

// ===================== DASHBOARD INGENIERO =====================
export function IngenieroDashboard({ config, reports, planes, calculos }) {
  const totalIngresos = calculos?.totalIngresos || 0;
  const totalCostos = calculos?.totalCostos || 0;
  const resultadoDia = calculos?.resultadoDia || 0;
  const planesActivos = (planes || []).filter(p => p.estado === "activo");

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-bold text-gray-800">Dashboard Ingeniero</h2>
      <div className="grid grid-cols-2 gap-3">
        <Card className="border-emerald-200"><p className="text-xs text-gray-500">Ingresos Hoy</p><p className="text-lg font-bold text-emerald-600">{formatCLP(totalIngresos)}</p></Card>
        <Card className="border-red-200"><p className="text-xs text-gray-500">Costos Hoy</p><p className="text-lg font-bold text-red-600">{formatCLP(totalCostos)}</p></Card>
      </div>
      <Card className={resultadoDia >= 0 ? "border-emerald-200 bg-emerald-50/50" : "border-red-200 bg-red-50/50"}>
        <p className="text-xs text-gray-500 text-center">Resultado del Día</p>
        <p className={`text-2xl font-bold text-center ${resultadoDia >= 0 ? "text-emerald-600" : "text-red-600"}`}>{formatCLP(resultadoDia)}</p>
      </Card>
      <Card>
        <p className="text-sm font-medium text-gray-700 mb-2">Planes Activos</p>
        {planesActivos.length === 0
          ? <p className="text-xs text-gray-400 text-center py-4">Sin planes activos</p>
          : planesActivos.map(plan => {
              const punto = config.puntos_explotacion.find(p => p.id === plan.punto_explotacion_id);
              return (
                <div key={plan.id} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
                  <div>
                    <p className="text-sm font-medium text-gray-700">{punto?.nombre || "?"}</p>
                    <p className="text-xs text-gray-400">{plan.periodo.inicio} → {plan.periodo.fin}</p>
                  </div>
                  <Badge color="blue">{plan.tonelaje_total.toLocaleString()} ton</Badge>
                </div>
              );
            })}
      </Card>
    </div>
  );
}

// ===================== PLANIFICACIÓN DE EXPLOTACIÓN =====================
export function IngenieroPlanificacion({ config, planes, onSavePlan, onDeletePlan, currentUser, showToast }) {
  const [editingPlan, setEditingPlan] = useState(null);
  const [showNew, setShowNew] = useState(false);
  const planesActivos = (planes || []).filter(p => p.estado !== "completado");

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-gray-800">Planificación</h2>
        <Btn onClick={() => { setShowNew(true); setEditingPlan(null); }} variant="primary" size="sm"><Icon name="plus" size={14} /> Nuevo Plan</Btn>
      </div>

      {planesActivos.length === 0 && !showNew && (
        <EmptyState icon="plan" title="Sin planes" description="Crea un plan de explotación para distribuir tonelaje" />
      )}

      {planesActivos.map(plan => {
        const punto = config.puntos_explotacion.find(p => p.id === plan.punto_explotacion_id);
        const dias = getDiasHabiles(plan.periodo.inicio, plan.periodo.fin);
        return (
          <Card key={plan.id} className="border-blue-200">
            <div className="flex items-start justify-between mb-2">
              <div>
                <p className="text-sm font-bold text-gray-800">{punto?.nombre || "Punto eliminado"}</p>
                <p className="text-xs text-gray-500">{plan.periodo.inicio} → {plan.periodo.fin} · {dias.length} días hábiles</p>
              </div>
              <Badge color={plan.estado === "activo" ? "green" : "amber"}>{plan.estado === "activo" ? "Activo" : "Borrador"}</Badge>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center mb-3">
              <div><p className="text-xs text-gray-500">Tonelaje total</p><p className="text-sm font-bold">{plan.tonelaje_total.toLocaleString()}</p></div>
              <div><p className="text-xs text-gray-500">Método</p><p className="text-sm font-bold">{METODO_DISTRIBUCION_LABELS[plan.metodo_distribucion]}</p></div>
              <div><p className="text-xs text-gray-500">Prom/día</p><p className="text-sm font-bold">{dias.length > 0 ? Math.round(plan.tonelaje_total / dias.length) : 0}</p></div>
            </div>
            {/* Mini gráfico de barras */}
            <MiniChart distribucion={plan.distribucion_diaria} />
            <div className="flex gap-2 mt-3">
              <Btn onClick={() => { setEditingPlan(plan); setShowNew(true); }} variant="secondary" size="sm" className="flex-1"><Icon name="settings" size={14} /> Editar</Btn>
              <Btn onClick={() => { onDeletePlan(plan.id); showToast("Plan eliminado"); }} variant="danger" size="sm"><Icon name="trash" size={14} /></Btn>
            </div>
          </Card>
        );
      })}

      {showNew && (
        <PlanEditor
          plan={editingPlan}
          config={config}
          currentUser={currentUser}
          onSave={(plan) => { onSavePlan(plan); setShowNew(false); setEditingPlan(null); showToast("Plan guardado"); }}
          onCancel={() => { setShowNew(false); setEditingPlan(null); }}
        />
      )}
    </div>
  );
}

// ===================== EDITOR DE PLAN =====================
function PlanEditor({ plan, config, currentUser, onSave, onCancel }) {
  const [puntoId, setPuntoId] = useState(plan?.punto_explotacion_id || "");
  const [inicio, setInicio] = useState(plan?.periodo?.inicio || "");
  const [fin, setFin] = useState(plan?.periodo?.fin || "");
  const [tonelaje, setTonelaje] = useState(plan?.tonelaje_total || 0);
  const [metodo, setMetodo] = useState(plan?.metodo_distribucion || METODOS_DISTRIBUCION.LINEAL);
  const [kParam, setKParam] = useState(8);
  const [distribucion, setDistribucion] = useState(plan?.distribucion_diaria || []);
  const [estado, setEstado] = useState(plan?.estado || "borrador");

  const puntosOpts = config.puntos_explotacion.map(p => ({ value: p.id, label: p.nombre }));
  const diasHabiles = useMemo(() => inicio && fin ? getDiasHabiles(inicio, fin) : [], [inicio, fin]);

  const recalcDistribucion = (method, ton, ini, fi, k) => {
    if (!ini || !fi || ton <= 0) return [];
    switch (method) {
      case METODOS_DISTRIBUCION.LINEAL: return distribucionLineal(ton, ini, fi);
      case METODOS_DISTRIBUCION.CURVA_S: return distribucionCurvaS(ton, ini, fi, k);
      case METODOS_DISTRIBUCION.MANUAL: return distribucionManualInicial(ini, fi);
      default: return [];
    }
  };

  const handleGenerar = () => {
    const dist = recalcDistribucion(metodo, tonelaje, inicio, fin, kParam);
    setDistribucion(dist);
  };

  const handleMetodoChange = (m) => {
    setMetodo(m);
    if (inicio && fin && tonelaje > 0) {
      setDistribucion(recalcDistribucion(m, tonelaje, inicio, fin, kParam));
    }
  };

  const updateManualDay = (idx, val) => {
    const updated = [...distribucion];
    updated[idx] = { ...updated[idx], tonelaje: val };
    setDistribucion(updated);
  };

  const validacion = metodo === METODOS_DISTRIBUCION.MANUAL && distribucion.length > 0
    ? validarDistribucionManual(distribucion, tonelaje)
    : null;

  const handleSave = () => {
    const newPlan = {
      id: plan?.id || genId(),
      punto_explotacion_id: puntoId,
      periodo: { inicio, fin },
      tonelaje_total: tonelaje,
      metodo_distribucion: metodo,
      distribucion_diaria: distribucion,
      estado,
      created_by: currentUser.id,
      created_at: plan?.created_at || new Date().toISOString(),
      _meta: plan?._meta || createMeta(currentUser.id, currentUser.rol),
    };
    onSave(newPlan);
  };

  return (
    <Card className="border-blue-300 bg-blue-50/30">
      <h3 className="text-sm font-bold text-gray-800 mb-4">{plan ? "Editar Plan" : "Nuevo Plan de Explotación"}</h3>

      <Select label="Punto de explotación" value={puntoId} onChange={setPuntoId} options={puntosOpts} placeholder="Seleccionar punto" />

      <div className="grid grid-cols-2 gap-2">
        <Input label="Fecha inicio" type="date" value={inicio} onChange={setInicio} />
        <Input label="Fecha fin" type="date" value={fin} onChange={setFin} />
      </div>

      {diasHabiles.length > 0 && (
        <p className="text-xs text-gray-500 mb-2">{diasHabiles.length} días hábiles (lun-sáb)</p>
      )}

      <Input label="Tonelaje total (tons)" type="number" value={tonelaje || ""} onChange={setTonelaje} min={0} />

      <div className="mb-4">
        <p className="text-sm font-medium text-gray-600 mb-2">Método de distribución</p>
        <div className="flex gap-1">
          {Object.entries(METODO_DISTRIBUCION_LABELS).map(([key, label]) => (
            <button key={key} onClick={() => handleMetodoChange(key)}
              className={`flex-1 py-2 rounded-lg text-xs font-medium transition-colors ${metodo === key ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"}`}>
              {label}
            </button>
          ))}
        </div>
      </div>

      {metodo === METODOS_DISTRIBUCION.CURVA_S && (
        <div className="mb-4">
          <label className="block text-xs font-medium text-gray-600 mb-1">Pendiente (k): {kParam}</label>
          <input type="range" min={4} max={16} step={1} value={kParam}
            onChange={(e) => { const k = Number(e.target.value); setKParam(k); if (inicio && fin && tonelaje > 0) setDistribucion(distribucionCurvaS(tonelaje, inicio, fin, k)); }}
            className="w-full accent-blue-600" />
          <div className="flex justify-between text-xs text-gray-400"><span>Suave</span><span>Pronunciada</span></div>
        </div>
      )}

      <Btn onClick={handleGenerar} variant="secondary" className="w-full mb-4" disabled={!puntoId || !inicio || !fin || tonelaje <= 0}>
        <Icon name="chart" size={16} /> Generar Distribución
      </Btn>

      {distribucion.length > 0 && (
        <>
          <MiniChart distribucion={distribucion} height={120} />

          {metodo === METODOS_DISTRIBUCION.MANUAL && (
            <div className="mt-3">
              {validacion && (
                <div className={`text-xs p-2 rounded-lg mb-2 ${validacion.valido ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>
                  {validacion.valido
                    ? `Distribución correcta (${validacion.suma.toLocaleString()} / ${tonelaje.toLocaleString()} ton)`
                    : `Faltan ${validacion.diferencia.toLocaleString()} ton (${validacion.porcentaje}% asignado)`}
                </div>
              )}
              <div className="max-h-60 overflow-y-auto space-y-1">
                {distribucion.map((d, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <span className="text-xs text-gray-500 w-24">{d.fecha}</span>
                    <input type="number" value={d.tonelaje || ""} onChange={(e) => updateManualDay(i, Number(e.target.value) || 0)}
                      min={0} className="flex-1 px-2 py-1 bg-white border border-gray-300 rounded text-xs text-right" />
                    <span className="text-xs text-gray-400 w-8">ton</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      <div className="flex gap-2 mt-4">
        <Select label="Estado" value={estado} onChange={setEstado}
          options={[{ value: "borrador", label: "Borrador" }, { value: "activo", label: "Activo" }]} />
      </div>

      <div className="flex gap-2 mt-4">
        <Btn onClick={handleSave} variant="primary" className="flex-1" disabled={!puntoId || !inicio || !fin || tonelaje <= 0 || distribucion.length === 0}>
          <Icon name="save" size={16} /> Guardar Plan
        </Btn>
        <Btn onClick={onCancel} variant="secondary" className="flex-1">Cancelar</Btn>
      </div>
    </Card>
  );
}

// ===================== MINI GRÁFICO DE BARRAS =====================
function MiniChart({ distribucion, height = 60 }) {
  if (!distribucion || distribucion.length === 0) return null;
  const max = Math.max(...distribucion.map(d => d.tonelaje), 1);
  const barWidth = Math.max(2, Math.min(8, 300 / distribucion.length));

  return (
    <div className="bg-gray-50 rounded-lg p-2">
      <div className="flex items-end gap-px justify-center" style={{ height }}>
        {distribucion.map((d, i) => (
          <div key={i}
            className="bg-blue-500 rounded-t-sm hover:bg-blue-600 transition-colors"
            style={{ width: barWidth, height: Math.max(1, (d.tonelaje / max) * (height - 10)) }}
            title={`${d.fecha}: ${d.tonelaje} ton`}
          />
        ))}
      </div>
      <div className="flex justify-between text-[9px] text-gray-400 mt-1">
        <span>{distribucion[0]?.fecha}</span>
        <span>{distribucion[distribucion.length - 1]?.fecha}</span>
      </div>
    </div>
  );
}

// ===================== APROBACIÓN INGENIERO =====================
export function IngenieroApproval({ jefeData, onUpdateItem, allUsers }) {
  const pendingItems = (jefeData || []).filter(d =>
    d._meta && (d._meta.status === DATA_STATUS.APPROVED_L2)
  );

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-bold text-gray-800">Aprobaciones</h2>
      <ApprovalInbox pendingItems={pendingItems} onUpdateItem={onUpdateItem} allUsers={allUsers} />
    </div>
  );
}
