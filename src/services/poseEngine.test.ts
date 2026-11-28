import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeGarmentBoxFromLandmarks,
  estimateBodyProportionsFromLandmarks,
  getDefaultTorsoLandmarks,
  isBenignMediaPipeLog,
} from './poseEngine';

test('computeGarmentBoxFromLandmarks positions shirts on shoulders-to-waist and trousers on hips-to-ankles', () => {
  const landmarks = getDefaultTorsoLandmarks();
  const shirtBox = computeGarmentBoxFromLandmarks(landmarks, 'Shirts', 600, 800);
  const trouserBox = computeGarmentBoxFromLandmarks(landmarks, 'Trousers', 600, 800);
  const dressBox = computeGarmentBoxFromLandmarks(landmarks, 'Dresses', 600, 800);

  assert.ok(shirtBox.width > 120 && shirtBox.height > 120);
  assert.ok(trouserBox.y > shirtBox.y, 'Trousers should start lower than shirts');
  assert.ok(dressBox.height > shirtBox.height, 'Dresses should cover a longer vertical span than shirts');
  assert.equal(shirtBox.anchorZone, 'Shoulders to waist');
  assert.equal(trouserBox.anchorZone, 'Waist & hips to ankles');
});

test('estimateBodyProportionsFromLandmarks scales realistically with entered height and includes manual disclaimer', () => {
  const landmarks = getDefaultTorsoLandmarks();
  const shortEstimate = estimateBodyProportionsFromLandmarks(landmarks, 158, 'mediapipe');
  const tallEstimate = estimateBodyProportionsFromLandmarks(landmarks, 188, 'mediapipe');

  assert.ok(tallEstimate.estimatedShoulderCm > shortEstimate.estimatedShoulderCm);
  assert.ok(tallEstimate.estimatedInseamCm > shortEstimate.estimatedInseamCm);
  assert.equal(tallEstimate.confidence, 'MediaPipe Pose Landmarks');
  assert.match(tallEstimate.disclaimer, /manual/i);
});

test('isBenignMediaPipeLog identifies TensorFlow Lite XNNPACK INFO messages without suppressing real errors', () => {
  assert.equal(
    isBenignMediaPipeLog(['INFO: Created TensorFlow Lite XNNPACK delegate for CPU.']),
    true,
  );
  assert.equal(isBenignMediaPipeLog(['TypeError: Cannot read properties of null']), false);
  assert.equal(isBenignMediaPipeLog([new Error('Network request failed')]), false);
});
