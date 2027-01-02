// Miniatures for the painted globe. Shapes use a 32-unit square, with the light on
// the upper left. Pairs are corners and groups of four are curved brush strokes.
export const INK = '#4a3a35'
const PAPER = '#fff6dc', SUN = '#ffce59', RED = '#dc5c41', CLAY = '#a94132'
const LEAF = '#83b64c', PINE = '#34765a', WATER = '#5fb8cc'

function brush(g, small, border) {
  const weight = small ? 2.3 : 1.65
  function path(points) {
    g.beginPath()
    g.moveTo(...points[0])
    for (let i = 1; i < points.length; i++) {
      const p = points[i]
      if (p.length === 2) g.lineTo(...p)
      else g.quadraticCurveTo(...p)
    }
  }
  function paint(colour, points, edge) {
    if (border && !edge) return
    path(points)
    g.closePath()
    if (!border) { g.fillStyle = colour; g.fill() }
    if (edge) {
      g.strokeStyle = border ? PAPER : INK
      g.lineWidth = weight + (border ? small ? 3.8 : 2.4 : 0)
      g.stroke()
    }
  }
  return {
    small,
    shape: (colour, ...points) => paint(colour, points, true),
    wash: (colour, ...points) => paint(colour, points, false),
    line(colour, width, ...points) {
      if (border) return
      path(points)
      g.lineWidth = width
      g.strokeStyle = colour
      g.stroke()
    },
    dot(colour, x, y, r) {
      if (border) return
      g.fillStyle = colour
      g.beginPath()
      g.arc(x, y, r, 0, Math.PI * 2)
      g.fill()
    }
  }
}

function cottage({ shape, wash, line, dot, small }) {
  shape(PAPER, [6,15], [26,15], [26,27], [6,27])
  wash('#d1a27b', [19,16], [25,15], [25,26], [19,26])
  wash('#edc198', [7,14], [19,14], [19,20], [12,16,7,20])
  shape('#aa6640', [10,27], [10,22], [13,17,16,22], [16,27])
  shape('#bb6d4e', [20,10], [20,4], [24,4], [24,13])
  shape(RED, [2,17], [6,14,11,6], [12,4,15,5], [22,7], [24,13,30,17],
    [24,19,20,18], [13,11], [9,17,2,17])
  wash(CLAY, [14,6], [21,8], [24,14,28,16], [21,17])
  wash('#ff9f6b', [5,15], [12,5], [15,7], [11,8,5,15])
  if (!small) {
    line(INK, 1, [13,6], [20,17])
    dot(INK, 13, 16, 1.6)
    dot(SUN, 13, 16, .9)
    dot(SUN, 14, 24, .65)
    wash(INK, [21,20], [24,20], [24,24], [21,24])
    line(SUN, 1.4, [22.5,21], [22.5,23])
  }
}

const DRAW = {
  home: cottage,
  village({ shape, wash, line, small }) {
    function gable(x, y, roof, light) {
      shape(PAPER, [x-5,y], [x+5,y], [x+5,y+7], [x-5,y+7])
      wash('#c68e66', [x+1,y], [x+4,y], [x+4,y+6], [x+1,y+6])
      shape(roof, [x-7,y+1], [x,y-7], [x+7,y+1], [x,y+3,x-7,y+1])
      wash(light, [x-5,y], [x,y-5], [x+2,y-3])
      if (!small) line(INK, 2.2, [x-1,y+4], [x-1,y+6])
    }
    gable(11,10, '#5685a3', '#a4dddf')
    gable(22,16, '#efa13f', '#ffe181')
    gable(10,21, RED, '#ffb26c')
  },
  hive({ shape, wash, line, dot, small }) {
    shape('#d87e26', [4,26], [2,23,6,20], [3,17,8,14], [6,11,11,9],
      [11,3,16,3], [21,3,21,9], [26,11,24,14], [29,17,26,20], [30,23,28,26], [17,30,4,26])
    wash('#fac343', [5,25], [5,22,8,20], [6,17,10,14], [8,11,13,9],
      [12,4,16,4], [21,5,19,10], [23,11,21,15], [25,18,21,22], [19,29,5,25])
    wash('#ffeb98', [7,21], [6,18,10,14], [8,11,13,9], [13,5,17,5], [16,10,14,13], [14,20])
    line('#9f5328', 1.7, [8,14], [16,17,24,14])
    line('#9f5328', 1.7, [6,20], [11,22,26,20])
    if (!small) {
      line('#9f5328', 1.35, [11,9], [16,11,21,9])
      dot(PAPER, 12, 12, 1.1)
    }
    dot(INK, 16, 22, 3.6)
    dot('#a7683d', 16, 24, 1.2)
  },
  mill({ shape, wash, line, dot, small }) {
    shape('#e5ad6b', [11,11], [21,11], [24,28], [8,28])
    wash(PAPER, [12,13], [17,13], [14,27], [9,27])
    shape(RED, [9,13], [16,5], [23,13])
    line(INK, 3.8, [15,24], [15,27])
    shape(PAPER, [3,9], [6,4], [15,13], [22,1], [27,4], [17,14], [29,20], [26,25], [16,16], [10,27], [5,24], [14,15])
    if (!small) {
      line('#bd784c', 1.2, [6,6], [26,23])
      line('#bd784c', 1.2, [24,4], [8,24])
    }
    dot(INK, 16, 14.5, 3.2)
    dot(SUN, 16, 14.5, 1.6)
  },
  tree({ shape, wash, line, dot, small }) {
    shape('#aa6343', [8,28], [15,26,13,14], [19,14], [17,25,24,28])
    shape(PINE, [4,19], [0,13,6,10], [5,4,12,5], [19,-2,24,8], [33,9,28,16],
      [30,23,22,22], [18,25,14,21], [11,24,4,19])
    wash(LEAF, [5,17], [2,13,8,11], [6,5,13,6], [18,0,23,9], [28,9,27,13],
      [23,12,21,16], [17,14,13,18], [11,15,5,17])
    wash('#d5e684', [6,14], [6,12,10,11], [8,7,14,7], [17,3,20,7], [15,7,14,11], [11,10,9,14])
    if (!small) {
      line(INK, 1.6, [16,24], [16,20], [20,17])
      line(INK, 1.4, [16,23], [12,19])
      dot('#e4eb89', 23, 12, 1)
      dot('#d3dc78', 9, 17, 1.3)
    }
  },
  rice({ shape, wash, line, small }) {
    shape(WATER, [3,22], [4,18,14,18], [29,15,29,22], [31,27,18,28], [1,29,3,22])
    line('#f0f5ce', 1.5, [6,23], [12,26,17,25])
    shape(LEAF, [16,24], [16,12,28,9], [23,15,21,22])
    shape('#bace4c', [13,24], [11,18,4,11], [15,11,17,23])
    line(INK, 2.3, [16,22], [14,11,18,5])
    shape(SUN, [15,10], [14,0,23,4], [28,5,28,10], [26,13,22,9], [19,12,15,10])
    wash('#ffed9f', [16,7], [19,2,25,7])
    if (!small) {
      line('#8d5b2d', 1.2, [22,9], [22,6])
      line('#8d5b2d', 1.2, [19,10], [19,7])
      line('#376241', 1.35, [18,21], [20,16,24,13])
    }
  },
  museum({ shape, wash, line, dot, small }) {
    // Keeper stonework, the repaired round arch, twin lamps and the gold seal.
    shape('#d1a375', [3,26], [4,9], [7,9], [8,5], [13,5], [15,3],
      [21,3], [22,8], [28,8], [29,26])
    wash('#f2d9a5', [5,25], [5,10], [8,10], [9,6], [15,6], [16,4], [20,4], [20,25])
    shape(PAPER, [8,25], [8,17], [8,6,16,6], [24,6,24,17], [24,25])
    shape('#975637', [11,25], [11,17], [11,11,16,11], [21,11,21,17], [21,25])
    shape('#e6c797', [3,25], [29,25], [30,28], [2,28])
    dot(INK, 16, 8, 3.4)
    dot(SUN, 16, 8, 2.2)
    if (!small) {
      line('#6e3e32', 1.25, [16,12], [16,24])
      for (const x of [7,25]) {
        line(INK, 3.6, [x,15], [x,18])
        line(SUN, 2, [x,15.5], [x,17])
      }
    }
  },
  boat({ shape, wash, line, small }) {
    shape(PAPER, [14,2], [27,7,28,17], [20,15,14,18])
    wash('#f3c287', [16,6], [24,11,26,15], [21,14,16,16])
    shape('#ee7852', [12,7], [11,12,4,17], [12,17])
    line(INK, 1.7, [14,3], [14,22])
    shape(CLAY, [2,20], [15,22,30,19], [26,28,21,28], [7,28])
    wash('#f49355', [5,22], [16,24,27,21], [24,24], [8,25])
    if (!small) {
      line('#cd7549', 1.2, [15,4], [22,10,22,15])
      line('#fff0ae', 1.2, [7,22], [13,23,21,22])
    }
  },
  light({ shape, wash, line, small }) {
    shape(PAPER, [11,12], [21,12], [24,29], [8,29])
    wash('#a7b7b4', [17,13], [20,13], [23,28], [17,28])
    wash(RED, [11,17], [21,17], [22,22], [10,22])
    wash(CLAY, [17,17], [21,17], [22,22], [17,22])
    shape(SUN, [10,7], [22,7], [22,13], [10,13])
    shape(RED, [8,7], [16,1], [24,7])
    line(INK, 2, [8,13], [24,13])
    if (!small) {
      line(PAPER, 2, [14,9], [14,11])
      line(INK, 1.4, [19,8], [19,12])
      line(INK, 3, [15,26], [15,28])
    }
  },
  peak({ shape, wash, line, small }) {
    shape('#9898a7', [4,26], [14,14], [22,8], [30,26])
    shape('#9fa7ab', [1,26], [10,6,13,4], [17,7,24,26])
    wash('#e6dbae', [4,24], [10,9,13,6], [11,17], [14,15], [11,22])
    wash(PAPER, [8,14], [10,9,13,6], [17,12], [14,11], [12,14], [11,12])
    wash(PINE, [3,25], [5,19,12,22], [20,18,23,25])
    if (!small) {
      // The vermilion gate at the foot of the summit.
      line(INK, 3.5, [17,25], [17,17], [25,17], [25,25])
      line(RED, 2.1, [17,25], [17,17], [25,17], [25,25])
      line(INK, 3.4, [14,15], [21,17,28,15])
      line('#f58a56', 1.6, [14,15], [21,17,28,15])
    }
  }
}

export const ICONS = Object.keys(DRAW)

export function drawIcon(g, id, x, y, size, small = size < 20) {
  g.save()
  g.translate(x - size / 2, y - size / 2)
  g.scale(size / 32, size / 32)
  g.lineCap = g.lineJoin = 'round'
  // One continuous warm paper edge follows the silhouette, even on dark water.
  DRAW[id](brush(g, small, true))
  DRAW[id](brush(g, small, false))
  g.restore()
}

// One strip per visible map. Keep the canvas margin for the cut paper edges.
// A tick blits one cell per visible landmark and never rebuilds the brush paths.
const CELL = 80
export function makeMarks(small) {
  const strip = document.createElement('canvas')
  strip.width = CELL * ICONS.length
  strip.height = CELL
  const g = strip.getContext('2d')
  const at = {}
  for (const [i, id] of ICONS.entries()) {
    at[id] = i * CELL
    drawIcon(g, id, at[id] + CELL / 2, CELL / 2, 64, small)
  }
  return {
    draw(ctx, id, x, y, size, centre) {
      const span = size * CELL / 64
      // Let the player's arrow read over a busy roofline without moving the place.
      const distance = Math.hypot(x - centre, y - centre)
      const alpha = ctx.globalAlpha
      const edge = size * .5 + 10
      if (distance < edge) {
        const floor = small ? .24 : .6
        ctx.globalAlpha = alpha * (floor + (1 - floor) * Math.max(0, (distance - 6) / (edge - 6)))
      }
      ctx.drawImage(strip, at[id], 0, CELL, CELL, x - span / 2, y - span / 2, span, span)
      if (distance < edge) ctx.globalAlpha = alpha
    },
    dispose() { strip.width = strip.height = 0 }
  }
}

// The folded tip stays at the original bearing. Cream edging separates it from
// both evergreen crowns and the sea without a blurred glow over nearby places.
export function playerArrow(g, k, angle) {
  g.save()
  g.translate(k, k)
  g.rotate(angle)
  g.lineJoin = 'round'
  g.beginPath()
  g.moveTo(0, -9)
  g.lineTo(6, 6)
  g.lineTo(0, 3)
  g.lineTo(-6, 6)
  g.closePath()
  g.strokeStyle = PAPER
  g.lineWidth = 4.5
  g.stroke()
  g.fillStyle = '#ffe36a'
  g.fill()
  g.strokeStyle = INK
  g.lineWidth = 1.55
  g.stroke()
  g.fillStyle = '#f07829'
  g.beginPath()
  g.moveTo(0, -6.8)
  g.lineTo(4.8, 4.6)
  g.lineTo(0, 2.3)
  g.fill()
  g.restore()
}
