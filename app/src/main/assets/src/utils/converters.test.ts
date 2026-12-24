import test from 'node:test';
import assert from 'node:assert/strict';
import {
  convertUnit,
  percentOf,
  whatPercentOf,
  percentChange,
  calculateDateDifference,
  addDateOffset,
  calculateBmiMetric,
  convertAllBases,
} from './converters';

test('unit conversions across categories', () => {
  assert.equal(convertUnit(1, 'length', 'km', 'm'), 1000);
  assert.equal(convertUnit(100, 'temperature', 'c', 'f'), 212);
  assert.equal(convertUnit(0, 'temperature', 'c', 'k'), 273.15);
  assert.equal(Math.round(convertUnit(1, 'mass', 'kg', 'lb') * 1000) / 1000, 2.205);
  assert.equal(convertUnit(1, 'data', 'kb', 'b'), 1024);
});

test('percentage calculator helpers', () => {
  assert.equal(percentOf(15, 200), 30);
  assert.equal(whatPercentOf(25, 200), 12.5);
  assert.equal(whatPercentOf(10, 0), null);
  assert.equal(percentChange(100, 125), 25);
  assert.equal(percentChange(200, 150), -25);
  assert.equal(percentChange(0, 10), null);
});

test('date difference and offset calculations', () => {
  const diff = calculateDateDifference('2026-01-01', '2026-01-15');
  assert.ok(diff);
  assert.equal(diff.totalDays, 14);
  assert.equal(diff.weeks, 2);
  assert.equal(diff.remainingDays, 0);
  assert.equal(addDateOffset('2026-01-01', 10, 'days', 'add'), '2026-01-11');
  assert.equal(addDateOffset('2026-01-15', 2, 'weeks', 'subtract'), '2026-01-01');
});

test('BMI calculation and category', () => {
  const res = calculateBmiMetric(70, 175);
  assert.ok(res);
  assert.equal(Math.round(res.bmi * 10) / 10, 22.9);
  assert.equal(res.category, 'Normal weight');
  assert.equal(calculateBmiMetric(0, 175), null);
});

test('number base conversions and validation', () => {
  assert.deepEqual(convertAllBases('255', 10), {
    ok: true,
    bin: '11111111',
    oct: '377',
    dec: '255',
    hex: 'FF',
  });
  assert.deepEqual(convertAllBases('1A', 16), {
    ok: true,
    bin: '11010',
    oct: '32',
    dec: '26',
    hex: '1A',
  });
  assert.equal(convertAllBases('102', 2).ok, false);
  assert.equal(convertAllBases('89', 8).ok, false);
});
