import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateTurtleAgainstPreset,
  parsePythonTurtleCommands,
} from './turtleEngine';

test('parses Python Turtle commands including nested for loops and pen/color commands', () => {
  const { commands, error } = parsePythonTurtleCommands(`
color("#1D4ED8")
pendown()
for i in range(4):
    forward(100)
    right(90)
penup()
backward(10)
`);
  assert.equal(error, undefined);
  assert.equal(commands.length, 12); // color + pendown + 4*2 + penup + backward
});

test('all 3 presets (square, hexagon, star) achieve >= 95% accuracy with reference code', () => {
  const sq = evaluateTurtleAgainstPreset(
    `for i in range(4):\n    forward(100)\n    right(90)`,
    'square'
  );
  assert.ok(sq.accuracyPercent >= 95, `Square accuracy was ${sq.accuracyPercent}%`);
  assert.equal(sq.accepted, true);

  const hex = evaluateTurtleAgainstPreset(
    `for i in range(6):\n    forward(75)\n    right(60)`,
    'hexagon'
  );
  assert.ok(hex.accuracyPercent >= 95, `Hexagon accuracy was ${hex.accuracyPercent}%`);
  assert.equal(hex.accepted, true);

  const star = evaluateTurtleAgainstPreset(
    `for i in range(5):\n    forward(120)\n    right(144)`,
    'star'
  );
  assert.ok(star.accuracyPercent >= 95, `Star accuracy was ${star.accuracyPercent}%`);
  assert.equal(star.accepted, true);
});

test('incomplete shape or extra stray lines score below 95% and fail Accepted', () => {
  const incomplete = evaluateTurtleAgainstPreset(
    `for i in range(3):\n    forward(100)\n    right(90)`,
    'square'
  );
  assert.ok(incomplete.accuracyPercent < 95);
  assert.equal(incomplete.accepted, false);

  const extra = evaluateTurtleAgainstPreset(
    `for i in range(4):\n    forward(100)\n    right(90)\nforward(200)`,
    'square'
  );
  assert.ok(extra.accuracyPercent < 95);
  assert.equal(extra.accepted, false);
});
