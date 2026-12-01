// Draws one frame at time t: the animation's own kind of scene (staff, piano), then the title and
// progress line every video has. Pure: the same inputs always give the same picture.
import { CLEAN_FONT, titleCss } from './titles.js';

/**
 * Where the title sits, in the frame's pixels: its `top` and `bottom` edges. At the top of the frame
 * unless it has been dragged (`titleY`, its top as a share of the frame's height), and always kept
 * inside the frame. Null when there is no title.
 */
export function titleBand(layout, { title, titleScale = 1, titleY = null }) {
  if (!title) return null;
  const height = layout.titleSize * titleScale * 1.2;
  const margin = layout.height * 0.02;
  const wanted = titleY == null ? layout.titleTop : titleY * layout.height;
  const top = Math.max(margin, Math.min(layout.height - margin - height, wanted));
  return { top, bottom: top + height };
}

/** The title, in its face and size (`font` and `scale`, see titles.js), where `band` puts it. */
function drawTitle(ctx, layout, palette, title, font, scale, band) {
  if (!band) return;
  const px = layout.titleSize * scale;
  ctx.globalAlpha = 0.95;
  ctx.fillStyle = palette.ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = titleCss(font, px);
  ctx.fillText(title, layout.width / 2, band.top + px * 0.6, layout.width - layout.marginX * 2);
}

function drawProgress(ctx, layout, palette, t, duration) {
  if (!duration) return;
  const y = layout.height - (layout.portrait ? 170 : 70);
  const x0 = layout.marginX + layout.space;
  const w = layout.width - 2 * x0;
  ctx.globalAlpha = 0.25;
  ctx.fillStyle = palette.staff;
  ctx.fillRect(x0, y, w, 4);
  ctx.globalAlpha = 0.85;
  ctx.fillStyle = palette.lit[0];
  ctx.fillRect(x0, y, w * Math.min(1, Math.max(0, t / duration)), 4);
}

/**
 * `animation` carries its kind; `camera` is null for 2D, where `flatZoom` (for a kind with a
 * `flatZoomRange`) comes in closer; `everyNote` (for an animation with `everyNoteChoice`) gives each
 * note its own ball; `titleFont` must already be loaded; `titleY` is where the title was dragged to
 * (see titleBand).
 */
export function renderFrame(
  ctx,
  scene,
  {
    t,
    animation,
    palette,
    title,
    titleFont = CLEAN_FONT,
    titleScale = 1,
    titleY = null,
    camera,
    flatZoom = 1,
    everyNote = false,
  },
) {
  const { layout } = scene;
  ctx.save();
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  animation.kind.render(ctx, scene, t, animation, palette, camera, { flatZoom, everyNote });
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  drawTitle(ctx, layout, palette, title, titleFont, titleScale, titleBand(layout, { title, titleScale, titleY }));
  drawProgress(ctx, layout, palette, t, scene.duration);
  ctx.restore();
}
