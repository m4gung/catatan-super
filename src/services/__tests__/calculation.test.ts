import { describe, expect, it } from 'vitest';
import {
  evaluateCalculationSheet,
  evaluateInlineCalculationLine,
  evaluateSafeExpression,
} from '@/services/calculationEngine';

describe('Smart Calculation Engine', () => {
  it('evaluates arithmetic, functions, percentages, and currency units without eval', () => {
    expect(evaluateSafeExpression('120 * 4 + 20').value).toBe(500);
    expect(evaluateSafeExpression('sum(10, 20, 30)').value).toBe(60);
    expect(evaluateSafeExpression('avg(10, 20, 30)').value).toBe(20);
    expect(evaluateSafeExpression('15% of 200').value).toBe(30);
    expect(evaluateSafeExpression('100 + 10%').value).toBe(110);
    expect(evaluateSafeExpression('Rp 50000 * 3').formatted).toBe('Rp 150,000');
  });

  it('supports reactive multi-line variables in calculation sheets', () => {
    const sheet = evaluateCalculationSheet(
      [
        '// Monthly estimate',
        'price = 25000',
        'qty = 4',
        'subtotal = price * qty',
        'tax = subtotal * 11%',
        'total = subtotal + tax',
      ].join('\n')
    );

    expect(sheet.variables.subtotal).toBe(100000);
    expect(sheet.variables.tax).toBe(11000);
    expect(sheet.variables.total).toBe(111000);
  });

  it('evaluates inline "=" trigger lines using preceding sheet variables', () => {
    const prev = 'rate = 150\nhours = 8';
    expect(evaluateInlineCalculationLine('rate * hours =', prev)).toBe('rate * hours = 1,200');
    expect(evaluateInlineCalculationLine('not math =', prev)).toBeNull();
  });
});
