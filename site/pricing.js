// Lógica de cálculo pura (sin acceso al DOM) para poder probarla con node:test.

export const MAX_FLOOR = 10;
export const MAX_QTY = 99;
export const MAX_KM = 2000;

/** Redondea a 2 decimales evitando errores de coma flotante. */
export function round2(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/** Redondea hacia arriba al múltiplo de 5 más cercano (precios más legibles). */
export function ceil5(value) {
  return Math.ceil(value / 5) * 5;
}

/** Convierte un valor a entero acotado; cualquier cosa no numérica cuenta como el mínimo. */
export function clampInt(value, min, max) {
  const n = Number.parseInt(String(value), 10);
  if (!Number.isFinite(n)) return min;
  return Math.min(max, Math.max(min, n));
}

/** Volumen en m³ de un bulto a partir de medidas en centímetros. Devuelve null si son inválidas. */
export function volumeFromCm(lengthCm, widthCm, heightCm) {
  const dims = [lengthCm, widthCm, heightCm].map(Number);
  if (dims.some((d) => !Number.isFinite(d) || d < 1 || d > 400)) return null;
  return round2((dims[0] * dims[1] * dims[2]) / 1_000_000);
}

/** Suma de volumen de las líneas { volume, qty }. */
export function totalVolume(lines) {
  return round2(lines.reduce((acc, l) => acc + l.volume * clampInt(l.qty, 0, MAX_QTY), 0));
}

/** Cantidad total de bultos. */
export function totalPieces(lines) {
  return lines.reduce((acc, l) => acc + clampInt(l.qty, 0, MAX_QTY), 0);
}

/** Elige el tramo de distancia según km. Devuelve null si supera el máximo configurado. */
export function routeForKm(km, routes) {
  return routes.find((r) => km <= r.maxKm) ?? null;
}

/** Elige el vehículo más pequeño que cabe; si no cabe en ninguno, calcula los viajes del mayor. */
export function pickVehicle(volume, vehicles) {
  const sorted = [...vehicles].sort((a, b) => a.capacity - b.capacity);
  const fit = sorted.find((v) => volume <= v.capacity);
  const vehicle = fit ?? sorted[sorted.length - 1];
  const trips = fit ? 1 : Math.ceil(volume / vehicle.capacity);
  const loadPct = vehicle.capacity > 0 ? Math.min(100, Math.round((volume / (vehicle.capacity * trips)) * 100)) : 0;
  return { vehicle, trips, loadPct };
}

/** Recargo por plantas sin ascensor para un punto (origen o destino). */
export function floorPct(access, surcharges) {
  const floor = clampInt(access?.floor, 0, MAX_FLOOR);
  if (access?.lift || floor === 0) return 0;
  return floor * surcharges.noLiftPerFloorPct;
}

/** Interpreta 'AAAA-MM-DD' como fecha local (no UTC). Devuelve null si no es válida. */
export function parseLocalDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [y, m, d] = value.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  if (date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d) return null;
  return date;
}

/** Recargos por fecha: sábado, domingo y temporada alta. */
export function dateSurcharges(dateValue, surcharges) {
  const date = parseLocalDate(dateValue);
  const result = { saturday: false, sunday: false, highSeason: false, pct: 0 };
  if (!date) return result;
  const day = date.getDay();
  result.saturday = day === 6;
  result.sunday = day === 0;
  result.highSeason = surcharges.highSeasonMonths.includes(date.getMonth() + 1);
  if (result.saturday) result.pct += surcharges.saturdayPct;
  if (result.sunday) result.pct += surcharges.sundayPct;
  if (result.highSeason) result.pct += surcharges.highSeasonPct;
  return result;
}

/**
 * Calcula la estimación completa.
 * @param {object} input { lines, km, routeId, origin, destination, date, extras: string[] }
 * @param {object} cfg CONFIG
 */
export function estimate(input, cfg) {
  const volume = totalVolume(input.lines);
  const pieces = totalPieces(input.lines);
  const km = Number(input.km);
  const hasKm = Number.isFinite(km) && km > 0;

  const route = hasKm
    ? routeForKm(km, cfg.routes)
    : cfg.routes.find((r) => r.id === input.routeId) ?? cfg.routes[0];

  const { vehicle, trips, loadPct } = pickVehicle(volume, cfg.vehicles);
  const base = { volume, pieces, vehicle, trips, loadPct, route, outOfRange: !route, empty: volume <= 0 };

  if (!route || volume <= 0) {
    return { ...base, breakdown: [], total: null, consultExtras: [] };
  }

  const breakdown = [];
  const transport = { min: volume * route.rate.min, max: volume * route.rate.max };
  breakdown.push({ key: 'transport', label: `Transporte ${route.label.toLowerCase()} (${route.rate.min}–${route.rate.max} €/m³)`, min: transport.min, max: transport.max });

  const originPct = floorPct(input.origin, cfg.surcharges);
  const destPct = floorPct(input.destination, cfg.surcharges);
  const date = dateSurcharges(input.date, cfg.surcharges);
  const pct = originPct + destPct + date.pct;

  if (originPct + destPct > 0) {
    const f = (originPct + destPct) / 100;
    breakdown.push({ key: 'floors', label: `Plantas sin ascensor (+${originPct + destPct} %)`, min: transport.min * f, max: transport.max * f });
  }
  if (date.pct > 0) {
    const reasons = [date.saturday && 'sábado', date.sunday && 'domingo', date.highSeason && 'temporada alta'].filter(Boolean).join(', ');
    const f = date.pct / 100;
    breakdown.push({ key: 'date', label: `Fecha: ${reasons} (+${date.pct} %)`, min: transport.min * f, max: transport.max * f });
  }

  const adjusted = { min: transport.min * (1 + pct / 100), max: transport.max * (1 + pct / 100) };
  const service = { min: Math.max(cfg.minimum.min, adjusted.min), max: Math.max(cfg.minimum.max, adjusted.max) };
  if (service.min > adjusted.min || service.max > adjusted.max) {
    breakdown.push({ key: 'minimum', label: 'Ajuste al servicio mínimo', min: service.min - adjusted.min, max: service.max - adjusted.max });
  }

  const selected = new Set(input.extras ?? []);
  const consultExtras = [];
  let extrasMin = 0;
  let extrasMax = 0;
  for (const extra of cfg.extras) {
    if (!selected.has(extra.id)) continue;
    if (!extra.price) {
      consultExtras.push(extra);
      continue;
    }
    extrasMin += extra.price.min;
    extrasMax += extra.price.max;
    breakdown.push({ key: `extra-${extra.id}`, label: extra.label, min: extra.price.min, max: extra.price.max });
  }

  const total = { min: ceil5(service.min + extrasMin), max: ceil5(service.max + extrasMax) };
  return { ...base, breakdown, total, consultExtras, date };
}
