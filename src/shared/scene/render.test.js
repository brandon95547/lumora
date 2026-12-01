import { describe, expect, it } from 'vitest';
import { titleBand } from './render.js';
import { layoutFor } from './staff/layout.js';

const layout = layoutFor({ width: 1080, height: 1920 });

describe('titleBand', () => {
  it('is at the top until the title is dragged', () => {
    expect(titleBand(layout, { title: 'Song' }).top).toBe(layout.titleTop);
  });

  it('goes where it was dragged', () => {
    expect(titleBand(layout, { title: 'Song', titleY: 0.5 }).top).toBe(960);
  });

  it('stays inside the frame, whatever its size', () => {
    const band = titleBand(layout, { title: 'Song', titleScale: 1.7, titleY: 1 });
    expect(band.bottom).toBeLessThanOrEqual(1920);
    expect(titleBand(layout, { title: 'Song', titleY: -1 }).top).toBeGreaterThan(0);
  });

  it('is nothing without a title', () => {
    expect(titleBand(layout, { title: '' })).toBeNull();
  });
});
