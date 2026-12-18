import test from 'node:test';
import assert from 'node:assert/strict';
import {
  admitSos,
  getAllHospitalStrains,
  findBestHospital,
  getEffectiveLoad,
  resetState,
  CRITICAL_RATIO,
} from '../src/strainModel.js';
import { HOSPITALS } from '../src/data/hospitals.js';

test.beforeEach(() => resetState());

const byId = (id) => getAllHospitalStrains().find((h) => h.id === id);

test('all hospitals start NORMAL with zero load', () => {
  const strains = getAllHospitalStrains();
  assert.equal(strains.length, HOSPITALS.length);
  for (const h of strains) {
    assert.equal(h.status, 'NORMAL');
    assert.equal(h.effectiveLoad, 0);
    assert.equal(h.minutesToCritical, null);
  }
});

test('admitSos increases effective load for that hospital only', () => {
  admitSos('hosp_hkl');
  admitSos('hosp_hkl');
  assert.ok(Math.abs(getEffectiveLoad('hosp_hkl') - 2) < 0.01);
  assert.equal(getEffectiveLoad('hosp_ampang'), 0);
});

test('admitSos ignores unknown hospital ids', () => {
  assert.doesNotThrow(() => admitSos('does_not_exist'));
});

test('status escalates to WARNING and CRITICAL as load approaches capacity', (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: 1_000_000 }); // no decay: the load sits exactly on the threshold
  const pudu = HOSPITALS.find((h) => h.id === 'hosp_pudu'); // capacity 15
  for (let i = 0; i < Math.ceil(pudu.capacity * 0.6); i++) admitSos(pudu.id);
  assert.equal(byId(pudu.id).status, 'WARNING');

  for (let i = 0; i < pudu.capacity; i++) admitSos(pudu.id);
  const critical = byId(pudu.id);
  assert.equal(critical.status, 'CRITICAL');
  assert.equal(critical.minutesToCritical, 0);
  assert.ok(critical.strainRatio <= 1, 'strain ratio is capped at 1');
});

test('minutesToCritical is predicted from the recent admission rate', (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: 1_000_000 });
  admitSos('hosp_hkl'); // capacity 30 -> critical at 27; rate 0.5/min
  const hkl = byId('hosp_hkl');
  assert.ok(hkl.minutesToCritical > 0);
  assert.equal(hkl.minutesToCritical, Math.round((30 * CRITICAL_RATIO - hkl.effectiveLoad) / 0.5));
});

test('load decays over time (60s half-life)', (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: 1_000_000 });
  admitSos('hosp_hkl');
  t.mock.timers.tick(60_000);
  assert.ok(Math.abs(getEffectiveLoad('hosp_hkl') - 0.5) < 0.001);
  t.mock.timers.tick(5 * 60_000);
  assert.equal(getEffectiveLoad('hosp_hkl'), 0, 'admissions older than 5 minutes are dropped');
});

test('findBestHospital picks the nearest hospital', () => {
  const hkl = HOSPITALS.find((h) => h.id === 'hosp_hkl');
  assert.equal(findBestHospital({ lat: hkl.lat, lng: hkl.lng }).id, 'hosp_hkl');
});

test('findBestHospital skips critical hospitals', () => {
  const hkl = HOSPITALS.find((h) => h.id === 'hosp_hkl');
  for (let i = 0; i < hkl.capacity; i++) admitSos(hkl.id);
  assert.notEqual(findBestHospital({ lat: hkl.lat, lng: hkl.lng }).id, 'hosp_hkl');
});

test('findBestHospital falls back to the nearest hospital when all are critical', () => {
  for (const h of HOSPITALS) for (let i = 0; i < h.capacity; i++) admitSos(h.id);
  const hkl = HOSPITALS.find((h) => h.id === 'hosp_hkl');
  assert.equal(findBestHospital({ lat: hkl.lat, lng: hkl.lng }).id, 'hosp_hkl');
});
