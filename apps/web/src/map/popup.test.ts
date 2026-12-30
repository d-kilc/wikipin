import { describe, expect, it } from 'vitest';
import { GAP, popupAt, sideOf, TOP } from './popup.ts';

describe('sideOf', () => {
  const place = { lat: 10, lon: 20 };

  it('is the side where the flight doesn’t come from', () => {
    expect(sideOf({ from: { lat: 30, lon: 0 }, to: place })).toBe('below');
    expect(sideOf({ from: { lat: -30, lon: 0 }, to: place })).toBe('above');
  });
});

describe('popupAt', () => {
  const map = { width: 390, height: 600 };
  const popup = { width: 280, height: 140 };

  it('stands in the middle above its place, or below it', () => {
    const place = { x: 200, y: 300 };

    expect(popupAt(place, popup, map, 'above')).toEqual({
      side: 'above',
      left: 60,
      top: 300 - GAP - 140,
      tip: 140,
    });
    expect(popupAt(place, popup, map, 'below')).toMatchObject({ side: 'below', top: 300 + GAP });
  });

  it('stays on the map when its place is near the edge', () => {
    expect(popupAt({ x: 40, y: 300 }, popup, map, 'above')).toMatchObject({ left: 8, tip: 32 });
    expect(popupAt({ x: 350, y: 300 }, popup, map, 'above')).toMatchObject({ left: 102, tip: 248 });
  });

  it('leaves the map together with its place, so that its tip is never wrong', () => {
    const { left, tip } = popupAt({ x: -300, y: 300 }, popup, map, 'above');
    expect(left + tip).toBe(-300);
    expect(left + popup.width).toBeLessThan(0);
  });

  it('keeps its tip away from the rounded corners', () => {
    expect(popupAt({ x: 385, y: 300 }, popup, map, 'above')).toMatchObject({ left: 125, tip: 260 });
  });

  it('changes sides when there is only room on the other one', () => {
    expect(popupAt({ x: 200, y: 200 }, popup, map, 'above').side).toBe('below');
    expect(popupAt({ x: 200, y: 560 }, popup, map, 'below').side).toBe('above');
  });

  it('covers its place when there is no room on either side', () => {
    const low = { width: 390, height: 320 };
    const place = { x: 200, y: 190 };
    expect(popupAt(place, popup, low, 'above')).toMatchObject({ side: 'over', top: TOP });
    expect(popupAt(place, popup, low, 'below')).toMatchObject({ side: 'over', top: 172 });
  });

  it('shows its first words when it is higher than the map', () => {
    const large = { width: 280, height: 400 };
    expect(popupAt({ x: 200, y: 100 }, large, { width: 390, height: 320 }, 'below').top).toBe(TOP);
  });
});
