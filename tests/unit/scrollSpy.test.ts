import { describe, expect, it } from 'vitest';
import { selectActiveId, type SectionPosition } from '../../src/modules/scrollSpy';

const sections: SectionPosition[] = [
  { id: 'before-you-start', top: 800 },
  { id: 'equipment', top: 2000 },
  { id: 'holding', top: 3500 },
];

describe('selectActiveId', () => {
  it('returns null above the first section (hero territory)', () => {
    expect(selectActiveId(sections, 0, 88)).toBeNull();
  });

  it('activates a section once its top crosses the reading line', () => {
    expect(selectActiveId(sections, 712, 88)).toBe('before-you-start');
    expect(selectActiveId(sections, 1911, 88)).toBe('before-you-start');
    expect(selectActiveId(sections, 1912, 88)).toBe('equipment');
  });

  it('keeps the last section active at the bottom of the page', () => {
    expect(selectActiveId(sections, 99999, 88)).toBe('holding');
  });

  it('handles an empty section list', () => {
    expect(selectActiveId([], 500, 88)).toBeNull();
  });
});
