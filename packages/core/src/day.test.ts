import * as fc from 'fast-check';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { dayNumber, dayOf, endOfDay } from './day.ts';

const inZone = (zone: string) => vi.stubEnv('TZ', zone);

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('dayOf', () => {
  it.each([
    ['Pacific/Kiritimati', '2027-01-01'],
    ['Asia/Tokyo', '2027-01-01'],
    ['Europe/London', '2026-12-31'],
    ['America/New_York', '2026-12-31'],
    ['Pacific/Pago_Pago', '2026-12-31'],
  ])('goes by the calendar in %s', (zone, day) => {
    inZone(zone);

    expect(dayOf(new Date('2026-12-31T16:00:00Z'))).toBe(day);
  });

  it('changes at midnight', () => {
    inZone('America/New_York');

    expect(dayOf(new Date('2026-03-08T23:59:59.999'))).toBe('2026-03-08');
    expect(dayOf(new Date('2026-03-09T00:00:00'))).toBe('2026-03-09');
  });
});

describe('endOfDay', () => {
  const hoursLeft = (moment: Date) => (endOfDay(moment).getTime() - moment.getTime()) / 3_600_000;

  it.each([
    ['an ordinary day', '2026-03-07', 24],
    ['the day the clocks go forward', '2026-03-08', 23],
    ['the day the clocks go back', '2026-11-01', 25],
  ])('knows how long %s is', (_, day, hours) => {
    inZone('America/New_York');

    expect(hoursLeft(new Date(`${day}T00:00:00`))).toBe(hours);
  });

  it('works where the clocks skip midnight itself', () => {
    inZone('America/Santiago');
    const lastMinute = new Date('2026-09-05T23:59:00');

    expect(hoursLeft(lastMinute)).toBeCloseTo(1 / 60);
    expect(dayOf(endOfDay(lastMinute))).toBe('2026-09-06');
  });

  it('is the first moment of the next day, everywhere and always', async () => {
    const zones = [
      'Africa/Cairo',
      'America/Havana',
      'America/Santiago',
      'America/St_Johns',
      'Asia/Beirut',
      'Asia/Kathmandu',
      'Australia/Lord_Howe',
      'Pacific/Kiritimati',
      'UTC',
    ];

    await fc.assert(
      fc.property(
        fc.constantFrom(...zones),
        fc.date({ min: new Date('2026-01-01'), max: new Date('2036-01-01'), noInvalidDate: true }),
        (zone, moment) => {
          inZone(zone);
          const end = endOfDay(moment);
          const justBefore = new Date(end.getTime() - 1);

          expect(dayOf(justBefore)).toBe(dayOf(moment));
          expect(dayNumber(dayOf(end))).toBe(dayNumber(dayOf(moment)) + 1);
        },
      ),
    );
  });
});

describe('dayNumber', () => {
  it('counts on over the end of a month, a leap day and a year', () => {
    const days = ['2028-02-28', '2028-02-29', '2028-03-01', '2028-12-31', '2029-01-01'];
    const [first = 0, ...rest] = days.map(dayNumber);

    expect(rest.map((number) => number - first)).toEqual([1, 2, 307, 308]);
  });
});
