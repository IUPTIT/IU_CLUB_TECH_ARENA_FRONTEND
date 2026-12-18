import test from 'node:test';
import assert from 'node:assert/strict';
import { CONTEST_PROBLEMS } from '../../data/problems';
import { runTestCases } from './codeJudge';
import { runBirdSimulation } from '../bird/birdEngine';

test('Round 2 Sensor Lie problem genuinely FAILS buggy starter code (or/||) and PASSES fixed code (and/&&) in Python, C, and C++17', () => {
  const prob = CONTEST_PROBLEMS.find((p) => p.id === 'r2-phong-may')!;
  for (const lang of ['python', 'c', 'cpp'] as const) {
    const buggy = runTestCases(lang, prob.starterCode[lang], prob.testCases);
    assert.equal(buggy.allPassed, false, `${lang} buggy starter must fail`);

    const fixed = runTestCases(lang, prob.solutionCode[lang], prob.testCases);
    assert.equal(fixed.allPassed, true, `${lang} fixed solution must pass all tests`);
  }
});

test('Round 2 Canteen Queue fill-in-the-blank FAILS starter and PASSES fixed max(d+x, 0) in Python, C, C++17', () => {
  const prob = CONTEST_PROBLEMS.find((p) => p.id === 'r2-cang-tin')!;
  for (const lang of ['python', 'c', 'cpp'] as const) {
    const buggy = runTestCases(lang, prob.starterCode[lang], prob.testCases);
    assert.equal(buggy.allPassed, false, `${lang} starter must fail`);

    const fixed = runTestCases(lang, prob.solutionCode[lang], prob.testCases);
    assert.equal(fixed.allPassed, true, `${lang} solution must pass`);
  }
});

test('all code-judged problems across Rounds 1, 2, 3 pass 100% of testCases with their reference solutions in Python, C, and C++17', () => {
  const codeProblems = CONTEST_PROBLEMS.filter(
    (p) => !['blockly_maze', 'blockly_bird', 'blockly_turtle'].includes(p.engineType)
  );
  for (const prob of codeProblems) {
    for (const lang of ['python', 'c', 'cpp'] as const) {
      const res = runTestCases(lang, prob.solutionCode[lang], prob.testCases);
      assert.equal(
        res.allPassed,
        true,
        `${prob.id} (${lang}) failed: ${JSON.stringify(res.verdicts.filter((v) => !v.passed))}`
      );
    }
  }
});

test('Blockly Bird Drone simulation passes with proper condition and crashes into RF obstacle if flying straight right', () => {
  const passRes = runBirdSimulation(`if not da_thu_du_lieu():\n    bay_huong(90)\nelse:\n    bay_huong(0)`);
  assert.equal(passRes.passed, true);
  assert.equal(passRes.pickedUpData, true);
  assert.equal(passRes.reachedGoal, true);

  const crashRes = runBirdSimulation(`bay_huong(0)`);
  assert.equal(crashRes.passed, false);
  assert.equal(crashRes.crashed, true);
});
