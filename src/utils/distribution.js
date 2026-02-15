/**
 * Distribución de tonelaje para planes de explotación
 * Tres métodos: lineal, curva S, manual
 */

/**
 * Calcula días hábiles entre dos fechas (lun-sáb, excluye domingos)
 */
export function getDiasHabiles(inicio, fin) {
  const dias = [];
  const d = new Date(inicio + "T12:00:00");
  const end = new Date(fin + "T12:00:00");
  while (d <= end) {
    if (d.getDay() !== 0) { // 0 = domingo
      dias.push(d.toISOString().split("T")[0]);
    }
    d.setDate(d.getDate() + 1);
  }
  return dias;
}

/**
 * Distribución lineal/homogénea
 * Reparte el tonelaje equitativamente entre los días hábiles
 */
export function distribucionLineal(tonelajeTotal, inicio, fin) {
  const dias = getDiasHabiles(inicio, fin);
  if (dias.length === 0) return [];
  const tonDiario = tonelajeTotal / dias.length;
  // Redondear y ajustar el último día para que la suma sea exacta
  const distribucion = dias.map((fecha, i) => ({
    fecha,
    tonelaje: i < dias.length - 1 ? Math.round(tonDiario * 100) / 100 : 0
  }));
  const sumaAnterior = distribucion.slice(0, -1).reduce((s, d) => s + d.tonelaje, 0);
  distribucion[distribucion.length - 1].tonelaje = Math.round((tonelajeTotal - sumaAnterior) * 100) / 100;
  return distribucion;
}

/**
 * Distribución en Curva S (sigmoide)
 * Arranque lento → aceleración → pico → desaceleración → cierre lento
 * k = pendiente de la curva (default 8, rango 4-16)
 */
export function distribucionCurvaS(tonelajeTotal, inicio, fin, k = 8) {
  const dias = getDiasHabiles(inicio, fin);
  if (dias.length === 0) return [];

  const n = dias.length;
  const mid = (n - 1) / 2;

  // Calcular valores acumulados de la sigmoide
  const sigmoid = (t) => 1 / (1 + Math.exp(-k * (t - mid) / n));

  // Valores acumulados normalizados
  const acumulados = dias.map((_, i) => sigmoid(i));
  const minS = acumulados[0];
  const maxS = acumulados[n - 1];
  const rango = maxS - minS;

  // Normalizar acumulados a [0, tonelajeTotal]
  const acumNorm = acumulados.map(v => ((v - minS) / rango) * tonelajeTotal);

  // Convertir acumulados a diarios (diferencias)
  const distribucion = dias.map((fecha, i) => {
    const tonelaje = i === 0 ? acumNorm[0] : acumNorm[i] - acumNorm[i - 1];
    return { fecha, tonelaje: Math.round(tonelaje * 100) / 100 };
  });

  // Ajustar último día para que la suma sea exacta
  const sumaActual = distribucion.reduce((s, d) => s + d.tonelaje, 0);
  distribucion[distribucion.length - 1].tonelaje += Math.round((tonelajeTotal - sumaActual) * 100) / 100;

  return distribucion;
}

/**
 * Inicializa distribución manual (todos en 0)
 */
export function distribucionManualInicial(inicio, fin) {
  const dias = getDiasHabiles(inicio, fin);
  return dias.map(fecha => ({ fecha, tonelaje: 0 }));
}

/**
 * Valida que la suma de la distribución manual coincida con el tonelaje total
 */
export function validarDistribucionManual(distribucion, tonelajeTotal) {
  const suma = distribucion.reduce((s, d) => s + (d.tonelaje || 0), 0);
  const diferencia = Math.abs(suma - tonelajeTotal);
  return {
    valido: diferencia < 0.01,
    suma,
    diferencia: tonelajeTotal - suma,
    porcentaje: tonelajeTotal > 0 ? (suma / tonelajeTotal * 100).toFixed(1) : 0
  };
}

/**
 * Genera datos para gráfico de la distribución
 * Retorna datos diarios y acumulados
 */
export function datosGrafico(distribucion) {
  let acumulado = 0;
  return distribucion.map(d => {
    acumulado += d.tonelaje;
    return {
      fecha: d.fecha,
      diario: d.tonelaje,
      acumulado: Math.round(acumulado * 100) / 100
    };
  });
}
