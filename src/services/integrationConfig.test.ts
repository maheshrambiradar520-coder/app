import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clampGarmentOverlay,
  estimateRouteMetrics,
  getKeylessCapabilities,
} from './integrationConfig';

test('getKeylessCapabilities confirms 100% keyless open-source providers without external keys', () => {
  const caps = getKeylessCapabilities();
  assert.equal(caps.maps.provider, 'osm_leaflet');
  assert.equal(caps.maps.requiresKey, false);
  assert.equal(caps.virtualTryOn.provider, 'mediapipe_canvas_2d');
  assert.equal(caps.aiEngine.provider, 'transformers_js_with_rule_fallback');
  assert.equal(caps.payments.provider, 'cod_and_simulated_demo');
  assert.equal(caps.storage.provider, 'indexeddb_with_json_export');
  assert.equal(caps.appUrl, 'http://localhost:3000');
});

test('estimateRouteMetrics calculates reasonable Bengaluru road distance and walk/drive times', () => {
  const chickpet = { lat: 12.9698, lng: 77.5772 };
  const indiranagar = { lat: 12.9784, lng: 77.6408 };
  const drive = estimateRouteMetrics(chickpet, indiranagar, 'DRIVING');
  const walk = estimateRouteMetrics(chickpet, indiranagar, 'WALKING');
  assert.ok(Number(drive.distanceKm) > 5 && Number(drive.distanceKm) < 15);
  assert.ok(walk.durationMins > drive.durationMins);
});

test('clampGarmentOverlay enforces safe layout boundaries and sensible defaults', () => {
  const clamped = clampGarmentOverlay({
    topPct: -10,
    leftPct: 95,
    widthPct: 120,
    heightPct: 5,
    rotationDeg: 45,
    opacity: 2,
    zoneLabel: '  Shoulder & lapel frame  ',
  });
  assert.equal(clamped.topPct, 12);
  assert.equal(clamped.leftPct, 56);
  assert.equal(clamped.widthPct, 72);
  assert.equal(clamped.heightPct, 24);
  assert.equal(clamped.rotationDeg, 12);
  assert.equal(clamped.opacity, 0.96);
  assert.equal(clamped.zoneLabel, 'Shoulder & lapel frame');

  const defaults = clampGarmentOverlay(undefined);
  assert.equal(defaults.topPct, 26);
  assert.equal(defaults.zoneLabel, 'Upper torso & shoulders');
});
