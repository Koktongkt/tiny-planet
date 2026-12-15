// Projection shared by the first image, its lighting and the live camera.
// Use the actual garden rectangle, including when mobile browser bars resize it.
export function gardenLayout(width, height) {
  const portrait = width <= height
  return {
    x: width * (portrait ? .5 : .706),
    y: height * (portrait ? .302 : .46),
    scale: portrait ? Math.min(height / 6.94, width / 4.13) : Math.min(height / 4.55, width / 7.68)
  }
}
