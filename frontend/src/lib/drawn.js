// BadgeFit's own drawn exercise pictures (lib/police/move-art.js) in place of the library's photos
// and clips. Those are licensed to openGym (catalogue/media/NOTICE.md), so a build that may not
// carry them is made with VITE_DRAWN_MOVES=1: every picture is then a drawing of ours, or the
// muscles the exercise works where there is no drawing yet, and no media file is ever asked for.
// Replaced at build time, like MOBILE, so an ordinary build carries none of it.
export const DRAWN = import.meta.env?.VITE_DRAWN_MOVES === '1'
