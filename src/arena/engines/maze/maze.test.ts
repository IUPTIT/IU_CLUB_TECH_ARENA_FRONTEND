import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAZE_MAX_BLOCKS,
  runMazeAntiHardcodeSuite,
  validateBlockLimit,
} from './mazeEngine';

const RIGHT_HAND_SENSOR_CODE = `
while not da_den_dich():
    if co_duong_phai():
        re_phai()
        tien()
    elif co_duong_truoc():
        tien()
    else:
        re_trai()
`;

const HARDCODED_MAP0_ONLY_CODE = `
tien()
tien()
tien()
re_phai()
tien()
tien()
re_trai()
tien()
re_phai()
tien()
tien()
re_phai()
tien()
tien()
`;

test('right-hand sensor algorithm passes all 4 maps (1 public + 3 hidden) within maxBlocks=6', () => {
  const suite = runMazeAntiHardcodeSuite(RIGHT_HAND_SENSOR_CODE, 6, MAZE_MAX_BLOCKS);
  assert.equal(suite.withinBlockLimit, true);
  assert.equal(suite.passedCount, 4);
  assert.equal(suite.allPassed, true);
});

test('hardcoded path passes public map 0 but fails hidden maps with exact collision coordinates (r, c)', () => {
  const suite = runMazeAntiHardcodeSuite(HARDCODED_MAP0_ONLY_CODE, 6, MAZE_MAX_BLOCKS);
  assert.equal(suite.mapResults[0].passed, true, 'Hardcoded solution should pass public map 0');
  assert.equal(suite.allPassed, false, 'Hardcoded solution must fail hidden anti-hardcode suite');
  const failedHidden = suite.mapResults.slice(1).filter((m) => !m.passed);
  assert.ok(failedHidden.length >= 2, 'At least 2 hidden maps must fail hardcoded path');
  const collided = failedHidden.find((m) => m.collisionCoord !== undefined);
  assert.ok(collided && collided.collisionCoord, 'Collision must report exact (r, c) coordinates');
  assert.ok(typeof collided.collisionCoord.r === 'number');
  assert.ok(typeof collided.collisionCoord.c === 'number');
});

test('maxBlocks limit enforces block cap accurately', () => {
  assert.equal(validateBlockLimit(6, 6).withinLimit, true);
  assert.equal(validateBlockLimit(6, 6).remaining, 0);
  assert.equal(validateBlockLimit(7, 6).withinLimit, false);
  const suiteOver = runMazeAntiHardcodeSuite(RIGHT_HAND_SENSOR_CODE, 7, 6);
  assert.equal(suiteOver.allPassed, false);
});
