import test from 'node:test';
import assert from 'node:assert/strict';
import * as Blockly from 'blockly/core';
import * as BlocklyPython from 'blockly/python';
import {
  ensureRiptBlocklyRegistered,
  getSolutionWorkspaceState,
  getStarterWorkspaceState,
  getToolboxForMode,
  type BlocklyModeKey,
} from './blocklyConfig';
import { executeCodeOnInput, runTestCases } from '../judge/codeJudge';
import { CONTEST_PROBLEMS } from '../../data/problems';
import { evaluateTurtleAgainstPreset } from '../turtle/turtleEngine';
import { MAZE_MAX_BLOCKS, runMazeAntiHardcodeSuite } from '../maze/mazeEngine';
import { runBirdSimulation } from '../bird/birdEngine';

const LEGACY_MACROS = [
  'ript_ifttt_temp_rule',
  'ript_ifttt_garden_rule',
  'ript_udu_card_rule',
  'ript_udu_bus_rule',
  'ript_maze_if_elif_else',
  'ript_maze_if_else',
  'ript_maze_repeat_until_goal',
  'ript_maze_turn_move',
  'ript_bird_if_else',
  'ript_bird_if_coord',
  'ript_turtle_repeat',
];

function generateFromWorkspaceState(state: Record<string, unknown>): {
  code: string;
  blockCount: number;
} {
  ensureRiptBlocklyRegistered();
  const BlocklyCore =
    (Blockly as unknown as { default?: typeof Blockly }).default ?? Blockly;
  const PythonCore =
    (BlocklyPython as unknown as { default?: typeof BlocklyPython }).default ?? BlocklyPython;
  const ws = new BlocklyCore.Workspace();
  BlocklyCore.serialization.workspaces.load(state, ws);
  const code = PythonCore.pythonGenerator.workspaceToCode(ws);
  const blockCount = ws.getAllBlocks(false).length;
  ws.dispose();
  return { code, blockCount };
}

test('Category Toolbox uses Scratch 3.0 categoryToolbox with zero legacy macro blocks', () => {
  const modes: BlocklyModeKey[] = [
    'ifttt_fan',
    'ifttt_garden',
    'udu_card',
    'udu_bus',
    'maze',
    'bird',
    'turtle_square',
    'turtle_hexagon',
    'turtle_star',
    'puzzle',
  ];

  for (const mode of modes) {
    const tb = getToolboxForMode(mode);
    assert.equal(tb.kind, 'categoryToolbox', `Mode ${mode} must use categoryToolbox`);
    const serialized = JSON.stringify(tb);
    for (const legacy of LEGACY_MACROS) {
      assert.equal(
        serialized.includes(`"${legacy}"`),
        false,
        `Legacy macro ${legacy} must not appear in toolbox for ${mode}`
      );
    }
    const categories = tb.contents as Array<{ name: string; custom?: string }>;
    if (mode === 'puzzle') {
      assert.equal(categories.length, 1);
      assert.ok(categories[0].name.includes('Ghép cặp'));
      continue;
    }

    // Universal 5 categories for all coding problems
    assert.ok(categories.some((c) => c.name.includes('Sự kiện')));
    assert.ok(categories.some((c) => c.name.includes('Điều khiển')));
    assert.ok(categories.some((c) => c.name.includes('Logic')));
    assert.ok(categories.some((c) => c.custom === 'VARIABLE'));
    assert.ok(categories.some((c) => c.name.includes('Toán học')));

    // Mode-specific 6th category isolation
    if (mode.startsWith('turtle_')) {
      assert.equal(categories.length, 6);
      assert.ok(categories[5].name.includes('Turtle'));
    } else if (mode === 'maze') {
      assert.equal(categories.length, 6);
      assert.ok(categories[5].name.includes('Robot Byte'));
    } else if (mode === 'bird') {
      assert.equal(categories.length, 6);
      assert.ok(categories[5].name.includes('Drone'));
    } else {
      assert.equal(categories.length, 5);
    }
  }
});

test('Starter workspaces for all coding modes contain strictly 1 start hat block', () => {
  const codingModes: BlocklyModeKey[] = [
    'ifttt_fan',
    'ifttt_garden',
    'udu_card',
    'udu_bus',
    'maze',
    'bird',
    'turtle_square',
    'turtle_hexagon',
    'turtle_star',
  ];

  for (const mode of codingModes) {
    const starter = getStarterWorkspaceState(mode);
    const { blockCount } = generateFromWorkspaceState(starter);
    assert.equal(
      blockCount,
      1,
      `Starter workspace for ${mode} must have strictly 1 hat block (got ${blockCount})`
    );
  }
});

test('Atomic Blockly sample solutions generate valid Python 3 and pass 100% of test suites', () => {
  // 1. IFTTT Fan (Lớp học)
  const fanSol = generateFromWorkspaceState(getSolutionWorkspaceState('ifttt_fan'));
  assert.ok(fanSol.blockCount >= 8, `ifttt_fan must be multi-block atomic (got ${fanSol.blockCount})`);
  const fanProblem = CONTEST_PROBLEMS.find((p) => p.round === 1 && p.blocklyMode === 'ifttt_fan')!;
  const fanJudge = runTestCases('python', fanSol.code, fanProblem.testCases);
  assert.equal(fanJudge.allPassed, true, `Fan atomic solution failed: ${fanSol.code}`);

  // 2. IFTTT Garden (Vườn trường)
  const gardenSol = generateFromWorkspaceState(getSolutionWorkspaceState('ifttt_garden'));
  assert.ok(gardenSol.blockCount >= 8, `ifttt_garden must be multi-block atomic (got ${gardenSol.blockCount})`);
  const gardenProblem = CONTEST_PROBLEMS.find((p) => p.round === 1 && p.blocklyMode === 'ifttt_garden')!;
  const gardenJudge = runTestCases('python', gardenSol.code, gardenProblem.testCases);
  assert.equal(gardenJudge.allPassed, true, `Garden atomic solution failed: ${gardenSol.code}`);

  // 3. UDU Student Card (Cổng trường)
  const cardSol = generateFromWorkspaceState(getSolutionWorkspaceState('udu_card'));
  assert.ok(cardSol.blockCount >= 14, `udu_card must be multi-block atomic (got ${cardSol.blockCount})`);
  const cardProblem = CONTEST_PROBLEMS.find((p) => p.round === 1 && p.blocklyMode === 'udu_card')!;
  const cardJudge = runTestCases('python', cardSol.code, cardProblem.testCases);
  assert.equal(cardJudge.allPassed, true, `Card atomic solution failed: ${cardSol.code}`);

  // 4. UDU Bus Fare (Xe buýt)
  const busSol = generateFromWorkspaceState(getSolutionWorkspaceState('udu_bus'));
  assert.ok(busSol.blockCount >= 14, `udu_bus must be multi-block atomic (got ${busSol.blockCount})`);
  const busProblem = CONTEST_PROBLEMS.find((p) => p.round === 1 && p.blocklyMode === 'udu_bus')!;
  const busJudge = runTestCases('python', busSol.code, busProblem.testCases);
  assert.equal(busJudge.allPassed, true, `Bus atomic solution failed: ${busSol.code}`);

  // 5. Maze (Trạm điện — 4/4 maps & <= MAZE_MAX_BLOCKS)
  const mazeSol = generateFromWorkspaceState(getSolutionWorkspaceState('maze'));
  assert.ok(mazeSol.blockCount >= 8 && mazeSol.blockCount <= MAZE_MAX_BLOCKS);
  const mazeRes = runMazeAntiHardcodeSuite(mazeSol.code, mazeSol.blockCount, MAZE_MAX_BLOCKS);
  assert.equal(mazeRes.allPassed, true, `Maze atomic solution failed: ${mazeSol.code}`);

  // 6. Bird (Nhà thể chất)
  const birdSol = generateFromWorkspaceState(getSolutionWorkspaceState('bird'));
  assert.ok(birdSol.blockCount >= 6, `bird must be multi-block atomic (got ${birdSol.blockCount})`);
  const birdRes = runBirdSimulation(birdSol.code);
  assert.equal(birdRes.passed, true, `Bird atomic solution failed: ${birdSol.code}`);

  // 7. Turtle Hexagon & Star & Square
  for (const [mode, preset] of [
    ['turtle_square', 'square'],
    ['turtle_hexagon', 'hexagon'],
    ['turtle_star', 'star'],
  ] as const) {
    const tSol = generateFromWorkspaceState(getSolutionWorkspaceState(mode));
    assert.ok(tSol.blockCount >= 5);
    const tRes = evaluateTurtleAgainstPreset(tSol.code, preset);
    assert.equal(
      tRes.accepted,
      true,
      `Turtle ${mode} atomic solution failed (${tRes.accuracyPercent}%): ${tSol.code}`
    );
  }
});

test('Generalized Python 3 judge handles arbitrary student styles (custom var names, inverted if, math_change, pass, slices)', () => {
  // Custom variable name + inverted condition + function-level scoping across if/else
  const invertedFanCode = `
nhiet_do = None
ket_qua = None
nhiet_do = int(input())
if nhiet_do < 30:
  ket_qua = "TAT_QUAT"
else:
  ket_qua = "BAT_QUAT"
print(ket_qua)
`;
  const fanProblem = CONTEST_PROBLEMS.find((p) => p.id === 'r1-lop-hoc')!;
  assert.equal(runTestCases('python', invertedFanCode, fanProblem.testCases).allPassed, true);

  // Blockly math_change pattern + pass + range(int(N))
  const counterCode = `
from numbers import Number
dem = None
dem = 0
for count in range(int(int(input()))):
  if False:
    pass
  dem = (dem if isinstance(dem, Number) else 0) + 2
print(dem)
`;
  assert.equal(executeCodeOnInput('python', counterCode, '5').output, '10');

  // Nested slice + isdigit + len(str(...))
  const sliceCode = `
s = input().strip()
if len(str(s)) == 8 and str(s)[:2] == 'HS' and str(s)[int(2):int(8)].isdigit():
  print('HOP_LE')
else:
  print('KHONG_HOP_LE')
`;
  assert.equal(executeCodeOnInput('python', sliceCode, 'HS260123').output, 'HOP_LE');
  assert.equal(executeCodeOnInput('python', sliceCode, 'HS26A123').output, 'KHONG_HOP_LE');
  assert.equal(executeCodeOnInput('python', sliceCode, 'AB260123').output, 'KHONG_HOP_LE');
});
