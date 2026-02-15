/**
 * Pantallas del Jefe de Turno
 * Incluye todas las pantallas originales + bandeja de aprobación
 */
import { useState, useMemo } from "react";
import { Card, Input, Select, Btn, Icon, Badge, Collapsible, TabBar, EmptyState } from "../../components/common";
import ApprovalInbox from "../../components/approval/ApprovalInbox";
import { formatCLP, genId } from "../../utils/formatters";
import { DATA_STATUS } from "../../utils/constants";

// ===================== DASHBOARD JEFE =====================
export function JefeDashboard({ config, report, calculos }) {
  const { totalIngresos, totalCostos, totalGG, totalGastosAd, resultadoDia, margenesPorPunto } = calculos;
  return (
    <div className="space-y-4">
      <div className="text-center mb-2">
        <h2 className="text-lg font-bold text-gray-800">{config.nombre_faena}</h2>
        <p className="text-sm text-gray-500">{new Date(report.fecha + "T12:00:00").toLocaleDateString("es-CL", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}</p>
      </div>
      <Card className={`text-center ${resultadoDia >= 0 ? "border-emerald-200 bg-emerald-50/50" : "border-red-200 bg-red-50/50"}`}>
        <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Resultado del Día</p>
        <p className={`text-3xl font-bold ${resultadoDia >= 0 ? "text-emerald-600" : "text-red-600"}`}>{formatCLP(resultadoDia)}</p>
      </Card>
      <div className="grid grid-cols-2 gap-3">
        <Card><p className="text-xs text-gray-500">Ingresos Est.</p><p className="text-lg font-bold text-emerald-600">{formatCLP(totalIngresos)}</p></Card>
        <Card><p className="text-xs text-gray-500">Costos Directos</p><p className="text-lg font-bold text-red-600">{formatCLP(totalCostos)}</p></Card>
        <Card><p className="text-xs text-gray-500">Gastos Generales</p><p className="text-lg font-bold text-gray-600">{formatCLP(totalGG)}</p></Card>
        <Card><p className="text-xs text-gray-500">Gastos Adicionales</p><p className="text-lg font-bold text-gray-600">{formatCLP(totalGastosAd)}</p></Card>
      </div>
      <Card>
        <p className="text-sm font-medium text-gray-700 mb-3">Margen por Punto</p>
        {config.puntos_explotacion.length === 0
          ? <p className="text-sm text-gray-400 text-center py-4">Sin puntos configurados</p>
          : config.puntos_explotacion.map((punto) => {
              const m = margenesPorPunto[punto.id] || { ingreso: 0, costo: 0, margen: 0 };
              return (
                <div key={punto.id} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
                  <div><p className="text-sm font-medium text-gray-700">{punto.nombre}</p><p className="text-xs text-gray-400">{punto.sector} · Ley {punto.ley_estimada_porcentaje}%</p></div>
                  <Badge color={m.margen > 0 ? "green" : m.margen < 0 ? "red" : "gray"}>{formatCLP(m.margen)}</Badge>
                </div>
              );
            })}
      </Card>
      {report.cerrado && (
        <Card className="border-amber-300 bg-amber-50/50 text-center">
          <div className="flex items-center justify-center gap-2 text-amber-700"><Icon name="lock" size={16} /><span className="text-sm font-medium">Día cerrado</span></div>
        </Card>
      )}
    </div>
  );
}

// ===================== BANDEJA DE APROBACIÓN JEFE =====================
export function JefeApproval({ operatorData, onUpdateItem, allUsers }) {
  const pendingItems = (operatorData || []).filter(d =>
    d._meta && (d._meta.status === DATA_STATUS.SUBMITTED)
  );

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-bold text-gray-800">Aprobaciones</h2>
      <ApprovalInbox pendingItems={pendingItems} onUpdateItem={onUpdateItem} allUsers={allUsers} />
    </div>
  );
}

// ===================== ASISTENCIA =====================
export function JefeAsistencia({ config, report, updateReport, showToast, triggerSave }) {
  const disabled = report.cerrado;
  const getAsist = (pid) => report.asistencia.find((a) => a.persona_id === pid) || { persona_id: pid, presente: false, horas_extra: 0, observacion: "" };
  const updateAsist = (pid, field, val) => {
    const arr = [...report.asistencia];
    const idx = arr.findIndex((a) => a.persona_id === pid);
    if (idx >= 0) arr[idx] = { ...arr[idx], [field]: val };
    else arr.push({ persona_id: pid, presente: false, horas_extra: 0, observacion: "", [field]: val });
    updateReport({ asistencia: arr });
  };
  const presentes = report.asistencia.filter((a) => a.presente).length;
  const costoPersonal = report.asistencia.reduce((sum, a) => {
    if (!a.presente) return sum;
    const p = config.personal.find((x) => x.id === a.persona_id);
    return sum + (p ? p.costo_dia + (a.horas_extra || 0) * (p.costo_dia / 8) : 0);
  }, 0);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between"><h2 className="text-lg font-bold text-gray-800">Asistencia</h2><Badge color="blue">{presentes}/{config.personal.length}</Badge></div>
      <Card><p className="text-sm text-gray-500 mb-1">Costo personal del día</p><p className="text-xl font-bold text-gray-800">{formatCLP(costoPersonal)}</p></Card>
      {config.personal.length === 0
        ? <Card><p className="text-sm text-gray-400 text-center py-4">Configura el personal primero</p></Card>
        : config.personal.map((p) => {
            const a = getAsist(p.id);
            return (
              <Card key={p.id} className={a.presente ? "border-emerald-200" : ""}>
                <div className="flex items-start gap-3">
                  <button onClick={() => !disabled && updateAsist(p.id, "presente", !a.presente)} disabled={disabled}
                    className={`mt-1 w-6 h-6 rounded-md border-2 flex items-center justify-center flex-shrink-0 transition-colors ${a.presente ? "bg-emerald-500 border-emerald-500 text-white" : "border-gray-300"}`}>
                    {a.presente && <Icon name="check" size={14} />}
                  </button>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-800">{p.nombre}</p>
                    <p className="text-xs text-gray-400">{p.cargo} · {formatCLP(p.costo_dia)}/día</p>
                    {a.presente && (
                      <div className="grid grid-cols-2 gap-2 mt-2">
                        <Input label="Hrs extra" type="number" value={a.horas_extra || ""} onChange={(v) => updateAsist(p.id, "horas_extra", v)} min={0} disabled={disabled} />
                        <Input label="Obs." value={a.observacion} onChange={(v) => updateAsist(p.id, "observacion", v)} placeholder="Ej: llegó tarde" disabled={disabled} />
                      </div>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
      <Btn onClick={() => { triggerSave(); showToast("Asistencia guardada"); }} variant="primary" className="w-full" disabled={disabled}>
        <Icon name="save" size={16} /> Guardar Asistencia
      </Btn>
    </div>
  );
}

// ===================== OPERACIONES =====================
export function JefeOperaciones({ config, report, updateReport, showToast, triggerSave, calculos }) {
  const [activePunto, setActivePunto] = useState(config.puntos_explotacion[0]?.id || "");
  const disabled = report.cerrado;

  const getOps = (pid) => report.operaciones_por_punto.find((o) => o.punto_id === pid) || {
    punto_id: pid,
    perforacion: { metros_perforados: 0, cantidad_tiros: 0, diametro_mm: 76, maquina_id: "", horas_maquina: 0 },
    tronadura: { disparos: [] },
    ciclos: { mineral: { cargador_id: "", dumper_id: "", cantidad_ciclos: 0, volumen_por_ciclo_m3: 0, distancia_km: 0, horas_cargador: 0, horas_dumper: 0 }, esteril: { cargador_id: "", dumper_id: "", cantidad_ciclos: 0, volumen_por_ciclo_m3: 0, distancia_km: 0, horas_cargador: 0, horas_dumper: 0 } },
    otras_operaciones: [],
  };

  const updateOps = (pid, data) => {
    const arr = [...report.operaciones_por_punto];
    const idx = arr.findIndex((o) => o.punto_id === pid);
    const current = getOps(pid);
    const updated = { ...current, ...data };
    if (idx >= 0) arr[idx] = updated; else arr.push(updated);
    updateReport({ operaciones_por_punto: arr });
  };

  const updatePerf = (pid, field, val) => { const ops = getOps(pid); updateOps(pid, { perforacion: { ...ops.perforacion, [field]: val } }); };
  const addDisparo = (pid) => {
    const ops = getOps(pid);
    const punto = config.puntos_explotacion.find((p) => p.id === pid);
    updateOps(pid, { tronadura: { disparos: [...ops.tronadura.disparos, { id: genId(), tonelaje_estimado: 0, ley_estimada: punto?.ley_estimada_porcentaje || 0, tipo_material: "mineral", explosivos_usados: [] }] } });
  };
  const updateDisparo = (pid, did, field, val) => {
    const ops = getOps(pid);
    updateOps(pid, { tronadura: { disparos: ops.tronadura.disparos.map((d) => d.id === did ? { ...d, [field]: val } : d) } });
  };
  const removeDisparo = (pid, did) => {
    const ops = getOps(pid);
    updateOps(pid, { tronadura: { disparos: ops.tronadura.disparos.filter((d) => d.id !== did) } });
  };
  const updateExplosivo = (pid, did, eid, cant) => {
    const ops = getOps(pid);
    const disparos = ops.tronadura.disparos.map((d) => {
      if (d.id !== did) return d;
      const exps = [...d.explosivos_usados];
      const idx = exps.findIndex((e) => e.explosivo_id === eid);
      if (idx >= 0) { if (cant <= 0) exps.splice(idx, 1); else exps[idx] = { ...exps[idx], cantidad: cant }; }
      else if (cant > 0) exps.push({ explosivo_id: eid, cantidad: cant });
      return { ...d, explosivos_usados: exps };
    });
    updateOps(pid, { tronadura: { disparos } });
  };
  const updateCiclos = (pid, tipo, field, val) => { const ops = getOps(pid); updateOps(pid, { ciclos: { ...ops.ciclos, [tipo]: { ...ops.ciclos[tipo], [field]: val } } }); };
  const addOtraOp = (pid) => { const ops = getOps(pid); updateOps(pid, { otras_operaciones: [...ops.otras_operaciones, { id: genId(), descripcion: "", costo: 0 }] }); };
  const updateOtraOp = (pid, oid, field, val) => { const ops = getOps(pid); updateOps(pid, { otras_operaciones: ops.otras_operaciones.map((o) => o.id === oid ? { ...o, [field]: val } : o) }); };
  const removeOtraOp = (pid, oid) => { const ops = getOps(pid); updateOps(pid, { otras_operaciones: ops.otras_operaciones.filter((o) => o.id !== oid) }); };

  const perforadoras = config.maquinarias.filter((m) => m.tipo === "perforadora").map((m) => ({ value: m.id, label: `${m.marca} ${m.modelo}` }));
  const cargadores = config.maquinarias.filter((m) => m.tipo === "cargador").map((m) => ({ value: m.id, label: `${m.marca} ${m.modelo}` }));
  const dumpers = config.maquinarias.filter((m) => m.tipo === "dumper").map((m) => ({ value: m.id, label: `${m.marca} ${m.modelo}` }));

  if (config.puntos_explotacion.length === 0) return <Card><p className="text-sm text-gray-400 text-center py-8">Configura puntos de explotación primero</p></Card>;

  const ops = getOps(activePunto);
  const margen = calculos.margenesPorPunto[activePunto] || { ingreso: 0, costo: 0, margen: 0 };
  const costoPerf = ops.perforacion.horas_maquina * (config.maquinarias.find((m) => m.id === ops.perforacion.maquina_id)?.costo_hora || 0);

  const CiclosSection = ({ tipo, label }) => {
    const c = ops.ciclos[tipo];
    const costoCarg = c.horas_cargador * (config.maquinarias.find((m) => m.id === c.cargador_id)?.costo_hora || 0);
    const costoDump = c.horas_dumper * (config.maquinarias.find((m) => m.id === c.dumper_id)?.costo_hora || 0);
    return (
      <div className="mb-4">
        <p className="text-sm font-semibold text-gray-600 mb-2">{label}</p>
        <div className="grid grid-cols-2 gap-2">
          <Select label="Cargador" value={c.cargador_id} onChange={(v) => updateCiclos(activePunto, tipo, "cargador_id", v)} options={cargadores} placeholder="Seleccionar" disabled={disabled} />
          <Select label="Dumper" value={c.dumper_id} onChange={(v) => updateCiclos(activePunto, tipo, "dumper_id", v)} options={dumpers} placeholder="Seleccionar" disabled={disabled} />
          <Input label="N° ciclos" type="number" value={c.cantidad_ciclos || ""} onChange={(v) => updateCiclos(activePunto, tipo, "cantidad_ciclos", v)} min={0} disabled={disabled} />
          <Input label="Vol/ciclo (m³)" type="number" value={c.volumen_por_ciclo_m3 || ""} onChange={(v) => updateCiclos(activePunto, tipo, "volumen_por_ciclo_m3", v)} min={0} step={0.1} disabled={disabled} />
          <Input label="Distancia (km)" type="number" value={c.distancia_km || ""} onChange={(v) => updateCiclos(activePunto, tipo, "distancia_km", v)} min={0} step={0.1} disabled={disabled} />
          <Input label="Hrs cargador" type="number" value={c.horas_cargador || ""} onChange={(v) => updateCiclos(activePunto, tipo, "horas_cargador", v)} min={0} step={0.5} disabled={disabled} />
          <Input label="Hrs dumper" type="number" value={c.horas_dumper || ""} onChange={(v) => updateCiclos(activePunto, tipo, "horas_dumper", v)} min={0} step={0.5} disabled={disabled} />
        </div>
        <p className="text-xs text-gray-500 mt-1">Costo: {formatCLP(costoCarg + costoDump)}</p>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-bold text-gray-800">Operaciones por Punto</h2>
      <TabBar tabs={config.puntos_explotacion.map((p) => ({ value: p.id, label: p.nombre }))} active={activePunto} onChange={setActivePunto} />
      <Card className={`${margen.margen >= 0 ? "border-emerald-200" : "border-red-200"}`}>
        <div className="grid grid-cols-3 gap-2 text-center">
          <div><p className="text-xs text-gray-500">Ingreso</p><p className="text-sm font-bold text-emerald-600">{formatCLP(margen.ingreso)}</p></div>
          <div><p className="text-xs text-gray-500">Costo</p><p className="text-sm font-bold text-red-600">{formatCLP(margen.costo)}</p></div>
          <div><p className="text-xs text-gray-500">Margen</p><p className={`text-sm font-bold ${margen.margen >= 0 ? "text-emerald-600" : "text-red-600"}`}>{formatCLP(margen.margen)}</p></div>
        </div>
      </Card>

      <Collapsible title="Perforación" badge={<Badge color="amber">{formatCLP(costoPerf)}</Badge>}>
        <div className="grid grid-cols-2 gap-2">
          <Input label="Metros perforados" type="number" value={ops.perforacion.metros_perforados || ""} onChange={(v) => updatePerf(activePunto, "metros_perforados", v)} min={0} disabled={disabled} />
          <Input label="Cantidad tiros" type="number" value={ops.perforacion.cantidad_tiros || ""} onChange={(v) => updatePerf(activePunto, "cantidad_tiros", v)} min={0} disabled={disabled} />
          <Select label="Diámetro" value={ops.perforacion.diametro_mm} onChange={(v) => updatePerf(activePunto, "diametro_mm", Number(v))} disabled={disabled}
            options={[{ value: 51, label: '2"' }, { value: 64, label: '2.5"' }, { value: 76, label: '3"' }, { value: 89, label: '3.5"' }, { value: 102, label: '4"' }]} />
          <Select label="Perforadora" value={ops.perforacion.maquina_id} onChange={(v) => updatePerf(activePunto, "maquina_id", v)} options={perforadoras} placeholder="Seleccionar" disabled={disabled} />
          <Input label="Horas máquina" type="number" value={ops.perforacion.horas_maquina || ""} onChange={(v) => updatePerf(activePunto, "horas_maquina", v)} min={0} step={0.5} disabled={disabled} />
        </div>
      </Collapsible>

      <Collapsible title="Tronadura / Disparos" badge={<Badge color="amber">{ops.tronadura.disparos.length} disparos</Badge>}>
        {ops.tronadura.disparos.map((disp, idx) => {
          const costoExp = disp.explosivos_usados.reduce((s, eu) => { const exp = config.explosivos_catalogo.find((e) => e.id === eu.explosivo_id); return s + (exp ? exp.costo_unitario * eu.cantidad : 0); }, 0);
          return (
            <Card key={disp.id} className="mb-3 border-amber-100">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm font-semibold text-gray-700">Disparo #{idx + 1}</p>
                <div className="flex gap-2 items-center">
                  <Badge color="amber">{formatCLP(costoExp)}</Badge>
                  <button onClick={() => !disabled && removeDisparo(activePunto, disp.id)} disabled={disabled} className="text-red-400 hover:text-red-600"><Icon name="trash" size={16} /></button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Input label="Tonelaje (tons)" type="number" value={disp.tonelaje_estimado || ""} onChange={(v) => updateDisparo(activePunto, disp.id, "tonelaje_estimado", v)} min={0} disabled={disabled} />
                <Input label="Ley (%)" type="number" value={disp.ley_estimada || ""} onChange={(v) => updateDisparo(activePunto, disp.id, "ley_estimada", v)} min={0} step={0.01} disabled={disabled} />
              </div>
              <div className="flex gap-2 mb-3">
                {["mineral", "esteril"].map((t) => (
                  <button key={t} onClick={() => !disabled && updateDisparo(activePunto, disp.id, "tipo_material", t)} disabled={disabled}
                    className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${disp.tipo_material === t ? (t === "mineral" ? "bg-emerald-500 text-white" : "bg-gray-500 text-white") : "bg-gray-100 text-gray-500"}`}>
                    {t === "mineral" ? "Mineral" : "Estéril"}
                  </button>
                ))}
              </div>
              <p className="text-xs font-medium text-gray-600 mb-2">Explosivos:</p>
              {config.explosivos_catalogo.map((exp) => {
                const eu = disp.explosivos_usados.find((e) => e.explosivo_id === exp.id);
                return (
                  <div key={exp.id} className="flex items-center gap-2 mb-1">
                    <span className="text-xs text-gray-600 w-32 truncate">{exp.nombre} ({exp.unidad})</span>
                    <input type="number" value={eu?.cantidad || ""} onChange={(e) => !disabled && updateExplosivo(activePunto, disp.id, exp.id, Number(e.target.value) || 0)}
                      min={0} step={exp.unidad === "unidad" ? 1 : 0.5} disabled={disabled} className="flex-1 px-2 py-1 bg-gray-50 border border-gray-300 rounded text-xs" placeholder="0" />
                    <span className="text-xs text-gray-400 w-20 text-right">{formatCLP((eu?.cantidad || 0) * exp.costo_unitario)}</span>
                  </div>
                );
              })}
            </Card>
          );
        })}
        <Btn onClick={() => addDisparo(activePunto)} variant="secondary" className="w-full" disabled={disabled}><Icon name="plus" size={16} /> Agregar Disparo</Btn>
      </Collapsible>

      <Collapsible title="Carguío y Transporte">
        <CiclosSection tipo="mineral" label="MINERAL" /><hr className="my-3" /><CiclosSection tipo="esteril" label="ESTÉRIL" />
      </Collapsible>

      <Collapsible title="Otras Operaciones">
        {ops.otras_operaciones.map((op) => (
          <div key={op.id} className="flex items-end gap-2 mb-2">
            <div className="flex-1"><Input label="Descripción" value={op.descripcion} onChange={(v) => updateOtraOp(activePunto, op.id, "descripcion", v)} disabled={disabled} /></div>
            <div className="w-28"><Input label="Costo" type="number" value={op.costo || ""} onChange={(v) => updateOtraOp(activePunto, op.id, "costo", v)} min={0} disabled={disabled} /></div>
            <button onClick={() => !disabled && removeOtraOp(activePunto, op.id)} disabled={disabled} className="text-red-400 hover:text-red-600 mb-4"><Icon name="trash" size={16} /></button>
          </div>
        ))}
        <Btn onClick={() => addOtraOp(activePunto)} variant="secondary" size="sm" disabled={disabled}><Icon name="plus" size={14} /> Agregar</Btn>
      </Collapsible>

      <Btn onClick={() => { triggerSave(); showToast("Operaciones guardadas"); }} variant="primary" className="w-full" disabled={disabled}>
        <Icon name="save" size={16} /> Guardar Operaciones
      </Btn>
    </div>
  );
}

// ===================== COMBUSTIBLE =====================
export function JefeCombustible({ config, report, updateReport, showToast, triggerSave }) {
  const disabled = report.cerrado;
  const updateComb = (field, val) => updateReport({ combustible: { ...report.combustible, [field]: val } });
  const updateAsig = (maqId, litros) => {
    const arr = [...(report.combustible.asignacion || [])];
    const idx = arr.findIndex((a) => a.maquina_id === maqId);
    if (idx >= 0) arr[idx] = { ...arr[idx], litros }; else arr.push({ maquina_id: maqId, litros });
    updateReport({ combustible: { ...report.combustible, asignacion: arr } });
  };
  const totalAsignado = (report.combustible.asignacion || []).reduce((s, a) => s + (a.litros || 0), 0);
  const costoTotal = (report.combustible.diesel_litros || 0) * config.costo_combustible_litro;

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-bold text-gray-800">Combustible</h2>
      <Card>
        <Input label="Litros totales diésel" type="number" value={report.combustible.diesel_litros || ""} onChange={(v) => updateComb("diesel_litros", v)} min={0} disabled={disabled} />
        <div className="flex justify-between text-sm"><span className="text-gray-500">Costo total:</span><span className="font-bold">{formatCLP(costoTotal)}</span></div>
        <div className="flex justify-between text-xs mt-1">
          <span className="text-gray-400">Asignado: {totalAsignado}L</span>
          <span className={totalAsignado > (report.combustible.diesel_litros || 0) ? "text-red-500" : "text-gray-400"}>Sin asignar: {(report.combustible.diesel_litros || 0) - totalAsignado}L</span>
        </div>
      </Card>
      <Card>
        <p className="text-sm font-medium text-gray-700 mb-3">Asignación por máquina</p>
        {config.maquinarias.map((m) => {
          const asig = (report.combustible.asignacion || []).find((a) => a.maquina_id === m.id);
          return (
            <div key={m.id} className="flex items-center gap-3 mb-2">
              <span className="text-xs text-gray-600 flex-1 truncate">{m.marca} {m.modelo}</span>
              <input type="number" value={asig?.litros || ""} onChange={(e) => !disabled && updateAsig(m.id, Number(e.target.value) || 0)} min={0} disabled={disabled} className="w-20 px-2 py-1 bg-gray-50 border border-gray-300 rounded text-xs text-right" placeholder="0" />
              <span className="text-xs text-gray-400">L</span>
            </div>
          );
        })}
      </Card>
      <Btn onClick={() => { triggerSave(); showToast("Combustible guardado"); }} variant="primary" className="w-full" disabled={disabled}><Icon name="save" size={16} /> Guardar</Btn>
    </div>
  );
}

// ===================== GASTOS ADICIONALES =====================
export function JefeGastos({ report, updateReport, showToast, triggerSave }) {
  const disabled = report.cerrado;
  const categorias = ["mantenimiento", "insumos", "transporte externo", "otros"];
  const addGasto = () => updateReport({ gastos_adicionales: [...report.gastos_adicionales, { id: genId(), descripcion: "", monto: 0, categoria: "otros" }] });
  const updateGasto = (gid, field, val) => updateReport({ gastos_adicionales: report.gastos_adicionales.map((g) => g.id === gid ? { ...g, [field]: val } : g) });
  const removeGasto = (gid) => updateReport({ gastos_adicionales: report.gastos_adicionales.filter((g) => g.id !== gid) });
  const total = report.gastos_adicionales.reduce((s, g) => s + (g.monto || 0), 0);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between"><h2 className="text-lg font-bold text-gray-800">Gastos Adicionales</h2><Badge color="red">{formatCLP(total)}</Badge></div>
      {report.gastos_adicionales.map((g) => (
        <Card key={g.id}>
          <div className="flex items-start gap-2">
            <div className="flex-1">
              <Input label="Descripción" value={g.descripcion} onChange={(v) => updateGasto(g.id, "descripcion", v)} disabled={disabled} />
              <div className="grid grid-cols-2 gap-2">
                <Input label="Monto" type="number" value={g.monto || ""} onChange={(v) => updateGasto(g.id, "monto", v)} min={0} disabled={disabled} />
                <Select label="Categoría" value={g.categoria} onChange={(v) => updateGasto(g.id, "categoria", v)} disabled={disabled}
                  options={categorias.map((c) => ({ value: c, label: c.charAt(0).toUpperCase() + c.slice(1) }))} />
              </div>
            </div>
            <button onClick={() => !disabled && removeGasto(g.id)} disabled={disabled} className="text-red-400 hover:text-red-600 mt-6"><Icon name="trash" size={16} /></button>
          </div>
        </Card>
      ))}
      <Btn onClick={addGasto} variant="secondary" className="w-full" disabled={disabled}><Icon name="plus" size={16} /> Agregar Gasto</Btn>
      <Btn onClick={() => { triggerSave(); showToast("Gastos guardados"); }} variant="primary" className="w-full" disabled={disabled}><Icon name="save" size={16} /> Guardar</Btn>
    </div>
  );
}

// ===================== RESUMEN Y CIERRE =====================
export function JefeResumen({ config, report, updateReport, showToast, triggerSave, calculos }) {
  const { totalIngresos, totalCostos, totalGG, totalGastosAd, resultadoDia, margenesPorPunto } = calculos;
  return (
    <div className="space-y-4">
      <h2 className="text-lg font-bold text-gray-800">Resumen del Día</h2>
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-gray-200"><th className="text-left py-2 text-xs text-gray-500">Punto</th><th className="text-right py-2 text-xs text-gray-500">Ingreso</th><th className="text-right py-2 text-xs text-gray-500">Costo</th><th className="text-right py-2 text-xs text-gray-500">Margen</th></tr></thead>
            <tbody>
              {config.puntos_explotacion.map((p) => {
                const m = margenesPorPunto[p.id] || { ingreso: 0, costo: 0, margen: 0 };
                return <tr key={p.id} className="border-b border-gray-100"><td className="py-2 font-medium text-gray-700">{p.nombre}</td><td className="py-2 text-right text-emerald-600">{formatCLP(m.ingreso)}</td><td className="py-2 text-right text-red-600">{formatCLP(m.costo)}</td><td className={`py-2 text-right font-bold ${m.margen >= 0 ? "text-emerald-600" : "text-red-600"}`}>{formatCLP(m.margen)}</td></tr>;
              })}
              <tr className="border-t-2 border-gray-300 font-bold"><td className="py-2">Subtotal</td><td className="py-2 text-right text-emerald-600">{formatCLP(totalIngresos)}</td><td className="py-2 text-right text-red-600">{formatCLP(totalCostos)}</td><td className={`py-2 text-right ${totalIngresos - totalCostos >= 0 ? "text-emerald-600" : "text-red-600"}`}>{formatCLP(totalIngresos - totalCostos)}</td></tr>
            </tbody>
          </table>
        </div>
      </Card>
      <Card>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between"><span className="text-gray-500">Gastos generales:</span><span className="text-red-600">-{formatCLP(totalGG)}</span></div>
          <div className="flex justify-between"><span className="text-gray-500">Gastos adicionales:</span><span className="text-red-600">-{formatCLP(totalGastosAd)}</span></div>
          <hr />
          <div className="flex justify-between items-center">
            <span className="font-bold text-gray-800 text-base">RESULTADO DEL DÍA</span>
            <span className={`text-2xl font-bold ${resultadoDia >= 0 ? "text-emerald-600" : "text-red-600"}`}>{formatCLP(resultadoDia)}</span>
          </div>
        </div>
      </Card>
      <Card>
        <label className="block text-sm font-medium text-gray-600 mb-1">Observaciones</label>
        <textarea value={report.observaciones_generales || ""} onChange={(e) => updateReport({ observaciones_generales: e.target.value })} disabled={report.cerrado} rows={3} placeholder="Observaciones del día..."
          className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-amber-500 resize-none disabled:opacity-50" />
      </Card>
      {!report.cerrado ? (
        <Btn onClick={() => { updateReport({ cerrado: true }); triggerSave(); showToast("Día cerrado"); }} variant="danger" className="w-full"><Icon name="lock" size={16} /> Cerrar Día</Btn>
      ) : (
        <Card className="border-amber-300 bg-amber-50/50 text-center"><div className="flex items-center justify-center gap-2 text-amber-700"><Icon name="lock" size={16} /><span className="text-sm font-medium">Día cerrado</span></div></Card>
      )}
    </div>
  );
}
