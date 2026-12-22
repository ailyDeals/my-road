import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_HUD_LAYOUT,
  calculateDifficultyMultiplier,
  calculateImpactDamage,
  checkAabbOverlap,
  checkCrowdGameOver,
  clampHudLayout,
  getDistrictByDistance,
  getDistrictIndexByDistance,
  getSpawnIntervalSec,
  isFatalTrafficKind,
  pickWeightedTrafficKind,
  resolveResponsiveHudPositions,
  stepBattery,
} from './rules';
import { DISTRICTS } from './types';

test('district switches every 2000 meters across all 8 Bangladesh districts', () => {
  assert.equal(getDistrictIndexByDistance(0), 0);
  assert.equal(getDistrictByDistance(0).id, 'dhaka');
  assert.equal(getDistrictByDistance(1999).id, 'dhaka');
  assert.equal(getDistrictByDistance(2000).id, 'sylhet');
  assert.equal(getDistrictByDistance(4000).id, 'chattogram');
  assert.equal(getDistrictByDistance(14000).id, 'mymensingh');
  assert.equal(getDistrictByDistance(16000).id, 'dhaka');
});

test('combo damage multiplies on consecutive hits within window and resets after expiry', () => {
  const first = calculateImpactDamage(500, 0, 0);
  assert.equal(first.nextCombo, 1);
  assert.equal(first.points, 500);

  const second = calculateImpactDamage(500, first.nextCombo, 2.0);
  assert.equal(second.nextCombo, 2);
  assert.equal(second.points, 1000);

  const third = calculateImpactDamage(500, second.nextCombo, 1.5);
  assert.equal(third.nextCombo, 3);
  assert.equal(third.points, 1500);

  const reset = calculateImpactDamage(500, third.nextCombo, 0);
  assert.equal(reset.nextCombo, 1);
  assert.equal(reset.points, 500);
});

test('bus and truck hits are fatal while smaller vehicles are smashable', () => {
  assert.equal(isFatalTrafficKind('bus'), true);
  assert.equal(isFatalTrafficKind('truck'), true);
  assert.equal(isFatalTrafficKind('cng'), false);
  assert.equal(isFatalTrafficKind('car'), false);
  assert.equal(isFatalTrafficKind('bike'), false);
  assert.equal(isFatalTrafficKind('rickshaw'), false);
});

test('battery drains while driving and charges rapidly in yellow pole zone', () => {
  const drained = stepBattery(80, 20, false, 1);
  assert.ok(drained < 80);

  const charged = stepBattery(40, 0, true, 1);
  assert.ok(charged > 60);

  const capped = stepBattery(98, 0, true, 1);
  assert.equal(capped, 100);
});

test('crowd triggers game over at 3 grabbers or when stopped while grabbed', () => {
  assert.equal(checkCrowdGameOver(0, 0), null);
  assert.equal(checkCrowdGameOver(1, 15), null);
  assert.equal(checkCrowdGameOver(1, 0.5), 'crowd');
  assert.equal(checkCrowdGameOver(3, 25), 'crowd');
});

test('AABB overlap detects collisions accurately', () => {
  assert.equal(checkAabbOverlap(0, 0, 1, 1, 1.5, 0, 1, 1), true);
  assert.equal(checkAabbOverlap(0, 0, 1, 1, 3.0, 0, 1, 1), false);
});

test('difficulty ramps monotonically and spawn interval tightens cleanly', () => {
  assert.ok(calculateDifficultyMultiplier(5000) > calculateDifficultyMultiplier(0));
  assert.ok(getSpawnIntervalSec(5000) < getSpawnIntervalSec(0));
  assert.ok(getSpawnIntervalSec(0) <= 0.85);
  const kind = pickWeightedTrafficKind(DISTRICTS[1], () => 0.35);
  assert.ok(['bus', 'truck', 'cng', 'car', 'bike', 'rickshaw'].includes(kind));
});

test('Free Fire HUD layout clamps positions and scales safely', () => {
  const clamped = clampHudLayout({ xPct: -10, yPct: 120, scale: 3.0 });
  assert.equal(clamped.xPct, 6);
  assert.equal(clamped.yPct, 91);
  assert.equal(clamped.scale, 1.55);
});

test('HUD controls never overlap on small 640x360 landscape or 390x844 phones', () => {
  const small = resolveResponsiveHudPositions(DEFAULT_HUD_LAYOUT, 640, 360);
  assert.ok(small.right.xPx - small.left.xPx >= 55);
  assert.ok(small.gas.xPx - small.brake.xPx >= 60);

  const narrow = resolveResponsiveHudPositions(DEFAULT_HUD_LAYOUT, 390, 844);
  assert.ok(narrow.right.xPx - narrow.left.xPx >= 50);
  assert.ok(narrow.gas.xPx - narrow.brake.xPx >= 56);
});

import {
  computeChaseCameraTarget,
  computePlayerLevel,
  DEFAULT_PROGRESS,
  LOADING_TIPS_BN,
} from './rules';
import { VOICE_MP3_LIST } from './voiceMap';

test('player level and XP progress scale properly with runs and score', () => {
  const starter = computePlayerLevel(DEFAULT_PROGRESS);
  assert.equal(starter.level, 1);
  assert.equal(starter.xpPct, 0);

  const veteran = computePlayerLevel({
    ...DEFAULT_PROGRESS,
    totalRuns: 5,
    bestScore: 15000,
    highestDistrictIndex: 2,
  });
  assert.ok(veteran.level >= 4);
  assert.ok(veteran.xpPct >= 0 && veteran.xpPct <= 100);
});

test('all 6 required Bengali MP3 voice events are mapped with unique filenames', () => {
  const events = VOICE_MP3_LIST.map((x) => x.event);
  for (const req of ['hit', 'chase', 'bus', 'lowBattery', 'charging', 'gameover']) {
    assert.ok(events.includes(req as (typeof events)[number]));
  }
  const files = new Set(VOICE_MP3_LIST.map((x) => x.fileName));
  assert.equal(files.size, VOICE_MP3_LIST.length);
});

test('chase camera pulls back and increases FOV smoothly as speed rises', () => {
  const slow = computeChaseCameraTarget(0, 0);
  const fast = computeChaseCameraTarget(2, 1);
  assert.ok(fast.z > slow.z + 2.5);
  assert.ok(fast.fov > slow.fov + 12);
  assert.ok(fast.y < slow.y);
  assert.ok(LOADING_TIPS_BN.some((t) => t.includes('বাস')));
  assert.ok(LOADING_TIPS_BN.some((t) => t.includes('ব্যাটারি')));
});


