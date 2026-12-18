import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateAgeCompliance } from './compliance';

test('under 16 without parent approval is PENDING_PARENT_CONSENT, locked, 168h auto-delete', () => {
  const res = evaluateAgeCompliance('2011-05-15', '2027-01-01', false);
  assert.equal(res.age, 15);
  assert.equal(res.status, 'PENDING_PARENT_CONSENT');
  assert.equal(res.canEnterContest, false);
  assert.equal(res.autoDeleteAfterHours, 168);
});

test('under 16 with parent approval unlocks contest access', () => {
  const res = evaluateAgeCompliance('2011-05-15', '2027-01-01', true);
  assert.equal(res.age, 15);
  assert.equal(res.status, 'ACTIVE');
  assert.equal(res.canEnterContest, true);
  assert.equal(res.autoDeleteAfterHours, null);
});

test('age 16 to under 18 gets GUARDIAN_AWARD_NOTICE and can enter contest', () => {
  const res16 = evaluateAgeCompliance('2011-01-01', '2027-01-01', false);
  assert.equal(res16.age, 16);
  assert.equal(res16.status, 'GUARDIAN_AWARD_NOTICE');
  assert.equal(res16.canEnterContest, true);
  assert.equal(res16.requiresGuardianForAward, true);

  const res17 = evaluateAgeCompliance('2009-06-10', '2027-01-01', false);
  assert.equal(res17.age, 17);
  assert.equal(res17.status, 'GUARDIAN_AWARD_NOTICE');
  assert.equal(res17.canEnterContest, true);
});

test('age 18+ is fully ACTIVE with no guardian requirement', () => {
  const res18 = evaluateAgeCompliance('2009-01-01', '2027-01-01', false);
  assert.equal(res18.age, 18);
  assert.equal(res18.status, 'ACTIVE');
  assert.equal(res18.canEnterContest, true);
  assert.equal(res18.requiresGuardianForAward, false);
});
