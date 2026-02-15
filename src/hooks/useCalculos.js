import { useMemo } from "react";

export function useCalculos(config, report) {
  return useMemo(() => {
    const margenesPorPunto = {};
    let totalIngresos = 0, totalCostos = 0;
    config.puntos_explotacion.forEach((punto) => {
      const ops = report.operaciones_por_punto.find((o) => o.punto_id === punto.id);
      if (!ops) { margenesPorPunto[punto.id] = { ingreso: 0, costo: 0, margen: 0 }; return; }
      const maqPerf = config.maquinarias.find((m) => m.id === ops.perforacion.maquina_id);
      const costoPerf = (ops.perforacion.horas_maquina || 0) * (maqPerf?.costo_hora || 0);
      const costoTron = ops.tronadura.disparos.reduce((s, d) => s + d.explosivos_usados.reduce((se, eu) => { const exp = config.explosivos_catalogo.find((e) => e.id === eu.explosivo_id); return se + (exp ? exp.costo_unitario * eu.cantidad : 0); }, 0), 0);
      const calcCiclo = (c) => { const carg = config.maquinarias.find((m) => m.id === c.cargador_id); const dump = config.maquinarias.find((m) => m.id === c.dumper_id); return (c.horas_cargador || 0) * (carg?.costo_hora || 0) + (c.horas_dumper || 0) * (dump?.costo_hora || 0); };
      const costoPunto = costoPerf + costoTron + calcCiclo(ops.ciclos.mineral) + calcCiclo(ops.ciclos.esteril) + (ops.otras_operaciones || []).reduce((s, o) => s + (o.costo || 0), 0);
      const precioTonFino = config.tarifas_enami.precio_base_lb_usd * 2204.62 * config.tarifas_enami.tipo_cambio_usd_clp;
      const maquilaCLP = config.tarifas_enami.maquila_usd_ton * config.tarifas_enami.tipo_cambio_usd_clp;
      const ingresoPunto = ops.tronadura.disparos.reduce((s, d) => { if (d.tipo_material !== "mineral") return s; const tonFino = (d.tonelaje_estimado || 0) * ((d.ley_estimada || 0) / 100); return s + Math.max(0, tonFino * precioTonFino - (d.tonelaje_estimado || 0) * maquilaCLP); }, 0);
      margenesPorPunto[punto.id] = { ingreso: ingresoPunto, costo: costoPunto, margen: ingresoPunto - costoPunto };
      totalIngresos += ingresoPunto; totalCostos += costoPunto;
    });
    const costoPersonal = report.asistencia.reduce((sum, a) => { if (!a.presente) return sum; const p = config.personal.find((x) => x.id === a.persona_id); return sum + (p ? p.costo_dia + (a.horas_extra || 0) * (p.costo_dia / 8) : 0); }, 0);
    totalCostos += costoPersonal;
    totalCostos += (report.combustible.diesel_litros || 0) * config.costo_combustible_litro;
    const totalGG = config.gastos_generales_dia || 0;
    const totalGastosAd = report.gastos_adicionales.reduce((s, g) => s + (g.monto || 0), 0);
    return { totalIngresos, totalCostos, totalGG, totalGastosAd, resultadoDia: totalIngresos - totalCostos - totalGG - totalGastosAd, margenesPorPunto };
  }, [config, report]);
}
