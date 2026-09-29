import { describe, expect, it } from 'vitest';
import { axisTicks } from './axisTicks';

describe('axisTicks', () => {
  it('marks every hour across a short span', () => {
    expect(axisTicks({ startMinute: 540, endMinute: 780 })).toEqual([540, 600, 660, 720, 780]);
  });

  it('spaces the marks out on a long span, keeping both ends', () => {
    expect(axisTicks({ startMinute: 540, endMinute: 1020 })).toEqual([540, 660, 780, 900, 1020]);
  });

  it('starts on the first whole hour inside the span', () => {
    expect(axisTicks({ startMinute: 555, endMinute: 700 })).toEqual([600, 660]);
  });
});
