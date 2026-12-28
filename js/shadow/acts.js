// Small pieces of business that any puppet can do, given as arm targets for the F and B channels.
// Each returns a function, so the hand follows the face, the box or the other person while they move.

/** Hand clapped over one's own mouth. in/out nudges it, up moves it. */
export const shut = (out = 0, up = 0) => p => { const [x, y] = p.face(43, -20), s = p.v.face < 0 ? -1 : 1, k = p.v.size; return { w: 1, x: x + (5 + out) * s * k, y: y + (9 - up) * k, hw: 200 }; };
/** Wrist to a place on one's own head grid, hand pointing at angle hw (0 down, 90 ahead, 180 up). */
export const toFace = (gx, gy, hw = 180, side) => p => { const [x, y] = p.face(gx, gy); return { w: 1, x, y, hw, side }; };
/** Wrist to a point of any puppet's part, in that puppet's own drawing coordinates. */
export const toPart = (who, part, x, y, hw, side) => () => { const [X, Y] = who.point(part, x, y); return { w: 1, x: X, y: Y, hw, side }; };
/** Wrist to a place on the stage. */
export const toStage = (x, y, hw, side) => ({ w: 1, x, y, hw, side });
/** Some angles by name. */
export const ARM = { hang: [3, 8, 0], back: [-26, 62, 20], ahead: [84, 8, 0], up: [168, 12, 0], salute: null, folded: [34, 96, 0], hip: [-42, 104, 0], chest: [22, 112, 0] };
export const salute = toFace(88, -50, 238);
