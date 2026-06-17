import { GestureDescription, Finger, FingerCurl, FingerDirection } from 'fingerpose'

const { NoCurl, HalfCurl, FullCurl } = FingerCurl
const { VerticalUp, VerticalDown, HorizontalLeft, HorizontalRight,
        DiagonalUpLeft, DiagonalUpRight } = FingerDirection

function make(name, fn) {
  const g = new GestureDescription(name)
  fn(g)
  return g
}

// A: Fist, thumb beside (not over)
export const A = make('A', g => {
  ;[Finger.Index, Finger.Middle, Finger.Ring, Finger.Pinky].forEach(f => g.addCurl(f, FullCurl, 1.0))
  g.addCurl(Finger.Thumb, NoCurl, 1.0)
  g.addDirection(Finger.Thumb, VerticalUp, 1.0)
  g.addDirection(Finger.Thumb, DiagonalUpLeft, 0.8)
  g.addDirection(Finger.Thumb, DiagonalUpRight, 0.8)
})

// B: 4 fingers straight up, thumb tucked across palm
export const B = make('B', g => {
  g.addCurl(Finger.Thumb, FullCurl, 1.0)
  ;[Finger.Index, Finger.Middle, Finger.Ring, Finger.Pinky].forEach(f => {
    g.addCurl(f, NoCurl, 1.0)
    g.addDirection(f, VerticalUp, 1.0)
  })
})

// C: All fingers half-curled forming a C shape
export const C = make('C', g => {
  g.addCurl(Finger.Thumb, NoCurl, 0.9)
  ;[Finger.Index, Finger.Middle, Finger.Ring, Finger.Pinky].forEach(f =>
    g.addCurl(f, HalfCurl, 1.0))
})

// D: Index up, others curl around to touch thumb
export const D = make('D', g => {
  g.addCurl(Finger.Index, NoCurl, 1.0)
  g.addDirection(Finger.Index, VerticalUp, 1.0)
  g.addCurl(Finger.Thumb, HalfCurl, 0.9)
  ;[Finger.Middle, Finger.Ring, Finger.Pinky].forEach(f => g.addCurl(f, FullCurl, 1.0))
})

// E: All fingers bent/hooked toward palm, thumb tucked
export const E = make('E', g => {
  g.addCurl(Finger.Thumb, FullCurl, 0.9)
  ;[Finger.Index, Finger.Middle, Finger.Ring, Finger.Pinky].forEach(f =>
    g.addCurl(f, HalfCurl, 1.0))
})

// F: Index+thumb circle, middle/ring/pinky up
export const F = make('F', g => {
  g.addCurl(Finger.Index, HalfCurl, 1.0)
  g.addCurl(Finger.Thumb, NoCurl, 1.0)
  ;[Finger.Middle, Finger.Ring, Finger.Pinky].forEach(f => {
    g.addCurl(f, NoCurl, 1.0)
    g.addDirection(f, VerticalUp, 1.0)
  })
})

// G: Index points horizontally to the side, thumb parallel
export const G = make('G', g => {
  g.addCurl(Finger.Index, NoCurl, 1.0)
  g.addDirection(Finger.Index, HorizontalLeft, 1.0)
  g.addDirection(Finger.Index, HorizontalRight, 1.0)
  g.addCurl(Finger.Thumb, NoCurl, 0.9)
  ;[Finger.Middle, Finger.Ring, Finger.Pinky].forEach(f => g.addCurl(f, FullCurl, 1.0))
})

// H: Index+middle point horizontally together
export const H = make('H', g => {
  ;[Finger.Index, Finger.Middle].forEach(f => {
    g.addCurl(f, NoCurl, 1.0)
    g.addDirection(f, HorizontalLeft, 1.0)
    g.addDirection(f, HorizontalRight, 1.0)
  })
  ;[Finger.Ring, Finger.Pinky].forEach(f => g.addCurl(f, FullCurl, 1.0))
})

// I: Only pinky up
export const I = make('I', g => {
  g.addCurl(Finger.Pinky, NoCurl, 1.0)
  g.addDirection(Finger.Pinky, VerticalUp, 1.0)
  g.addCurl(Finger.Thumb, FullCurl, 0.9)
  ;[Finger.Index, Finger.Middle, Finger.Ring].forEach(f => g.addCurl(f, FullCurl, 1.0))
})

// K: Index+middle up, thumb extended between them
export const K = make('K', g => {
  g.addCurl(Finger.Index, NoCurl, 1.0)
  g.addDirection(Finger.Index, VerticalUp, 1.0)
  g.addCurl(Finger.Middle, NoCurl, 0.9)
  g.addDirection(Finger.Middle, VerticalUp, 0.9)
  g.addCurl(Finger.Thumb, NoCurl, 1.0)
  g.addDirection(Finger.Thumb, DiagonalUpLeft, 0.9)
  g.addDirection(Finger.Thumb, DiagonalUpRight, 0.9)
  ;[Finger.Ring, Finger.Pinky].forEach(f => g.addCurl(f, FullCurl, 1.0))
})

// L: Index up + thumb out to the side (L shape)
export const L = make('L', g => {
  g.addCurl(Finger.Index, NoCurl, 1.0)
  g.addDirection(Finger.Index, VerticalUp, 1.0)
  g.addCurl(Finger.Thumb, NoCurl, 1.0)
  g.addDirection(Finger.Thumb, HorizontalLeft, 0.9)
  g.addDirection(Finger.Thumb, HorizontalRight, 0.9)
  ;[Finger.Middle, Finger.Ring, Finger.Pinky].forEach(f => g.addCurl(f, FullCurl, 1.0))
})

// M: Three fingers fold over thumb
export const M = make('M', g => {
  ;[Finger.Index, Finger.Middle, Finger.Ring, Finger.Pinky].forEach(f =>
    g.addCurl(f, FullCurl, 1.0))
  g.addCurl(Finger.Thumb, HalfCurl, 1.0)
})

// N: Two fingers fold over thumb
export const N = make('N', g => {
  ;[Finger.Index, Finger.Middle, Finger.Ring, Finger.Pinky].forEach(f =>
    g.addCurl(f, FullCurl, 1.0))
  g.addCurl(Finger.Thumb, HalfCurl, 0.9)
})

// O: All fingertips meet forming an O
export const O = make('O', g => {
  ;[Finger.Thumb, Finger.Index, Finger.Middle, Finger.Ring, Finger.Pinky].forEach(f =>
    g.addCurl(f, HalfCurl, 1.0))
})

// P: Like K but pointing downward
export const P = make('P', g => {
  g.addCurl(Finger.Index, NoCurl, 1.0)
  g.addDirection(Finger.Index, VerticalDown, 1.0)
  g.addCurl(Finger.Middle, NoCurl, 0.9)
  g.addCurl(Finger.Thumb, NoCurl, 1.0)
  ;[Finger.Ring, Finger.Pinky].forEach(f => g.addCurl(f, FullCurl, 1.0))
})

// Q: Like G but pointing downward
export const Q = make('Q', g => {
  g.addCurl(Finger.Index, NoCurl, 1.0)
  g.addDirection(Finger.Index, VerticalDown, 1.0)
  g.addCurl(Finger.Thumb, NoCurl, 0.9)
  ;[Finger.Middle, Finger.Ring, Finger.Pinky].forEach(f => g.addCurl(f, FullCurl, 1.0))
})

// R: Index+middle crossed/overlapping upward
export const R = make('R', g => {
  ;[Finger.Index, Finger.Middle].forEach(f => {
    g.addCurl(f, NoCurl, 1.0)
    g.addDirection(f, VerticalUp, 1.0)
  })
  g.addCurl(Finger.Thumb, FullCurl, 0.9)
  ;[Finger.Ring, Finger.Pinky].forEach(f => g.addCurl(f, FullCurl, 1.0))
})

// S: Fist with thumb folded over fingers
export const S = make('S', g => {
  ;[Finger.Index, Finger.Middle, Finger.Ring, Finger.Pinky].forEach(f =>
    g.addCurl(f, FullCurl, 1.0))
  g.addCurl(Finger.Thumb, HalfCurl, 1.0)
})

// T: Thumb pokes between index and middle
export const T = make('T', g => {
  ;[Finger.Index, Finger.Middle, Finger.Ring, Finger.Pinky].forEach(f =>
    g.addCurl(f, FullCurl, 1.0))
  g.addCurl(Finger.Thumb, NoCurl, 1.0)
  g.addDirection(Finger.Thumb, DiagonalUpLeft, 0.8)
  g.addDirection(Finger.Thumb, DiagonalUpRight, 0.8)
})

// U: Index+middle together pointing up
export const U = make('U', g => {
  ;[Finger.Index, Finger.Middle].forEach(f => {
    g.addCurl(f, NoCurl, 1.0)
    g.addDirection(f, VerticalUp, 1.0)
  })
  g.addCurl(Finger.Thumb, FullCurl, 0.9)
  ;[Finger.Ring, Finger.Pinky].forEach(f => g.addCurl(f, FullCurl, 1.0))
})

// V: Index+middle spread apart (peace/victory)
export const V = make('V', g => {
  ;[Finger.Index, Finger.Middle].forEach(f => {
    g.addCurl(f, NoCurl, 1.0)
    g.addDirection(f, VerticalUp, 0.9)
  })
  g.addCurl(Finger.Thumb, FullCurl, 0.8)
  ;[Finger.Ring, Finger.Pinky].forEach(f => g.addCurl(f, FullCurl, 1.0))
})

// W: Index+middle+ring spread upward
export const W = make('W', g => {
  ;[Finger.Index, Finger.Middle, Finger.Ring].forEach(f => {
    g.addCurl(f, NoCurl, 1.0)
    g.addDirection(f, VerticalUp, 0.9)
  })
  g.addCurl(Finger.Pinky, FullCurl, 1.0)
  g.addCurl(Finger.Thumb, FullCurl, 0.9)
})

// X: Index finger hooked/bent (half-curl)
export const X = make('X', g => {
  g.addCurl(Finger.Index, HalfCurl, 1.0)
  g.addDirection(Finger.Index, VerticalUp, 0.8)
  ;[Finger.Middle, Finger.Ring, Finger.Pinky].forEach(f => g.addCurl(f, FullCurl, 1.0))
  g.addCurl(Finger.Thumb, FullCurl, 0.8)
})

// Y: Thumb + pinky extended, others curled
export const Y = make('Y', g => {
  g.addCurl(Finger.Thumb, NoCurl, 1.0)
  g.addCurl(Finger.Pinky, NoCurl, 1.0)
  g.addDirection(Finger.Pinky, VerticalUp, 0.9)
  ;[Finger.Index, Finger.Middle, Finger.Ring].forEach(f => g.addCurl(f, FullCurl, 1.0))
})

// J and Z are dynamic (motion-based) — not included in static detection
export const ALL_GESTURES = [
  A, B, C, D, E, F, G, H, I, K, L, M, N, O, P, Q, R, S, T, U, V, W, X, Y
]
