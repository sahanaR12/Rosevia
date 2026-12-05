import { describe, expect, it } from 'vitest';
import {
  addMinorUnits,
  formatMoney,
  minorUnitsToMajorInput,
  multiplyMinorUnits,
  parseMajorToMinorUnits,
  PROPOSED_CURRENCY_CONFIG,
  subtractMinorUnits,
} from './money';

describe('money utilities', () => {
  it('parses decimal strings into exact integer minor units without float drift', () => {
    expect(parseMajorToMinorUnits('1499.50')).toBe(149950);
    expect(parseMajorToMinorUnits('2499.99')).toBe(249999);
    expect(parseMajorToMinorUnits('19.99')).toBe(1999);
    expect(parseMajorToMinorUnits('500')).toBe(50000);
    expect(parseMajorToMinorUnits('12.345')).toBeNull();
    expect(parseMajorToMinorUnits('-10')).toBeNull();
  });

  it('converts minor units back to major input string', () => {
    expect(minorUnitsToMajorInput(249900)).toBe('2499.00');
    expect(minorUnitsToMajorInput(null)).toBe('');
  });

  it('performs exact integer arithmetic and rejects floats', () => {
    expect(addMinorUnits(199900, 50000)).toBe(249900);
    expect(subtractMinorUnits(249900, 50000)).toBe(199900);
    expect(multiplyMinorUnits(125000, 3)).toBe(375000);
    expect(() => addMinorUnits(10.5, 20)).toThrow(RangeError);
    expect(() => multiplyMinorUnits(1000, -1)).toThrow(RangeError);
  });

  it('flags proposed INR currency as unconfirmed for production', () => {
    expect(PROPOSED_CURRENCY_CONFIG.code).toBe('INR');
    expect(PROPOSED_CURRENCY_CONFIG.confirmedForProduction).toBe(false);
    expect(formatMoney(150000)).toContain('1,500.00');
  });
});
