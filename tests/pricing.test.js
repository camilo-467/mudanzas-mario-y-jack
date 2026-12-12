// Pruebas de la lógica de precios con el runner nativo de Node (sin dependencias).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../site/config.js';
import {
  estimate, pickVehicle, routeForKm, floorPct, dateSurcharges, volumeFromCm, clampInt, parseLocalDate, ceil5,
} from '../site/pricing.js';

const base = { km: '', routeId: 'local', origin: { floor: 0, lift: true }, destination: { floor: 0, lift: true }, date: '', extras: [] };

test('sin muebles no hay precio', () => {
  const r = estimate({ ...base, lines: [] }, CONFIG);
  assert.equal(r.empty, true);
  assert.equal(r.total, null);
});

test('volumen pequeño aplica el servicio mínimo', () => {
  const r = estimate({ ...base, lines: [{ volume: 1.6, qty: 1 }] }, CONFIG);
  assert.deepEqual(r.total, { min: 120, max: 180 });
  assert.ok(r.breakdown.some((l) => l.key === 'minimum'));
});

test('20 m³ en ruta local: 600–1000 €', () => {
  const r = estimate({ ...base, lines: [{ volume: 2, qty: 10 }] }, CONFIG);
  assert.deepEqual(r.total, { min: 600, max: 1000 });
  assert.equal(r.vehicle.id, 'small');
});

test('los km eligen el tramo y fuera de rango no hay precio', () => {
  assert.equal(routeForKm(10, CONFIG.routes).id, 'local');
  assert.equal(routeForKm(40, CONFIG.routes).id, 'interurban');
  assert.equal(routeForKm(301, CONFIG.routes), null);
  const r = estimate({ ...base, km: 500, lines: [{ volume: 2, qty: 10 }] }, CONFIG);
  assert.equal(r.outOfRange, true);
  assert.equal(r.total, null);
});

test('plantas sin ascensor suman recargo y con ascensor no', () => {
  assert.equal(floorPct({ floor: 3, lift: false }, CONFIG.surcharges), 15);
  assert.equal(floorPct({ floor: 3, lift: true }, CONFIG.surcharges), 0);
  assert.equal(floorPct({ floor: 0, lift: false }, CONFIG.surcharges), 0);
  assert.equal(floorPct({ floor: 'abc', lift: false }, CONFIG.surcharges), 0);
});

test('recargos por fecha: sábado de agosto', () => {
  const d = dateSurcharges('2027-08-07', CONFIG.surcharges); // sábado
  assert.equal(d.saturday, true);
  assert.equal(d.highSeason, true);
  assert.equal(d.pct, 20);
  assert.equal(dateSurcharges('no-fecha', CONFIG.surcharges).pct, 0);
  assert.equal(parseLocalDate('2027-02-30'), null);
});

test('extras sin precio quedan a consultar', () => {
  const cfg = { ...CONFIG, extras: [{ id: 'x', label: 'Guardamuebles', price: null }] };
  const r = estimate({ ...base, extras: ['x'], lines: [{ volume: 2, qty: 10 }] }, cfg);
  assert.equal(r.consultExtras.length, 1);
  assert.deepEqual(r.total, { min: 600, max: 1000 });
});

test('vehículo y viajes cuando no cabe en el mayor', () => {
  const v = pickVehicle(120, CONFIG.vehicles);
  assert.equal(v.vehicle.id, 'large');
  assert.equal(v.trips, 2);
});

test('validación de entradas', () => {
  assert.equal(volumeFromCm(100, 50, 50), 0.25);
  assert.equal(volumeFromCm(0, 50, 50), null);
  assert.equal(volumeFromCm(500, 50, 50), null);
  assert.equal(volumeFromCm('x', 50, 50), null);
  assert.equal(clampInt('7', 0, 5), 5);
  assert.equal(clampInt(undefined, 1, 5), 1);
  assert.equal(ceil5(121), 125);
});
