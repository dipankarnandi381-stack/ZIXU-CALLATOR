import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateExpression, formatNumber } from './mathEngine';

test('basic arithmetic and operator precedence', () => {
  assert.deepEqual(evaluateExpression('2+3*4'), { ok: true, value: 14 });
  assert.deepEqual(evaluateExpression('(2+3)*4'), { ok: true, value: 20 });
  assert.deepEqual(evaluateExpression('10÷4'), { ok: true, value: 2.5 });
  assert.deepEqual(evaluateExpression('0.1+0.2'), { ok: true, value: 0.3 });
  assert.deepEqual(evaluateExpression('-5+12'), { ok: true, value: 7 });
  assert.deepEqual(evaluateExpression('2×(3+4)'), { ok: true, value: 14 });
  assert.deepEqual(evaluateExpression('2(3+4)'), { ok: true, value: 14 });
  assert.deepEqual(evaluateExpression('50%'), { ok: true, value: 0.5 });
});

test('scientific functions in DEG mode', () => {
  assert.deepEqual(evaluateExpression('sin(30)', { angleMode: 'DEG' }), { ok: true, value: 0.5 });
  assert.deepEqual(evaluateExpression('cos(60)', { angleMode: 'DEG' }), { ok: true, value: 0.5 });
  assert.deepEqual(evaluateExpression('tan(45)', { angleMode: 'DEG' }), { ok: true, value: 1 });
  assert.deepEqual(evaluateExpression('asin(0.5)', { angleMode: 'DEG' }), { ok: true, value: 30 });
  assert.deepEqual(evaluateExpression('acos(0.5)', { angleMode: 'DEG' }), { ok: true, value: 60 });
  assert.deepEqual(evaluateExpression('atan(1)', { angleMode: 'DEG' }), { ok: true, value: 45 });
});

test('scientific functions in RAD mode', () => {
  assert.deepEqual(evaluateExpression('sin(π÷2)', { angleMode: 'RAD' }), { ok: true, value: 1 });
  assert.deepEqual(evaluateExpression('cos(π)', { angleMode: 'RAD' }), { ok: true, value: -1 });
});

test('hyperbolic, logs, roots, powers, factorial, abs, constants', () => {
  assert.deepEqual(evaluateExpression('sinh(0)'), { ok: true, value: 0 });
  assert.deepEqual(evaluateExpression('cosh(0)'), { ok: true, value: 1 });
  assert.deepEqual(evaluateExpression('tanh(0)'), { ok: true, value: 0 });
  assert.deepEqual(evaluateExpression('log(1000)'), { ok: true, value: 3 });
  assert.deepEqual(evaluateExpression('ln(e)'), { ok: true, value: 1 });
  assert.deepEqual(evaluateExpression('√(144)'), { ok: true, value: 12 });
  assert.deepEqual(evaluateExpression('∛(27)'), { ok: true, value: 3 });
  assert.deepEqual(evaluateExpression('2^10'), { ok: true, value: 1024 });
  assert.deepEqual(evaluateExpression('2^3^2'), { ok: true, value: 512 });
  assert.deepEqual(evaluateExpression('5!'), { ok: true, value: 120 });
  assert.deepEqual(evaluateExpression('0!'), { ok: true, value: 1 });
  assert.deepEqual(evaluateExpression('abs(-42.5)'), { ok: true, value: 42.5 });
  assert.deepEqual(evaluateExpression('|-9|'), { ok: true, value: 9 });
});

test('error handling for invalid expressions and domain errors', () => {
  assert.equal(evaluateExpression('5÷0').ok, false);
  assert.equal(evaluateExpression('√(-4)').ok, false);
  assert.equal(evaluateExpression('log(0)').ok, false);
  assert.equal(evaluateExpression('asin(2)').ok, false);
  assert.equal(evaluateExpression('tan(90)', { angleMode: 'DEG' }).ok, false);
  assert.equal(evaluateExpression('(-1)!').ok, false);
  assert.equal(evaluateExpression('2+*3').ok, false);
  assert.equal(evaluateExpression('(2+3').ok, false);
  assert.equal(evaluateExpression('(2+3', { angleMode: 'DEG' }, true).ok, true);
});

test('formatting with thousands separators and scientific notation', () => {
  assert.equal(formatNumber(1234567.89), '1,234,567.89');
  assert.equal(formatNumber(1234567.89, { thousandsSeparator: false }), '1234567.89');
  assert.equal(formatNumber(1e15), '1e15');
  assert.equal(formatNumber(0), '0');
});
