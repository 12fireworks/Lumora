// Print the art and lettering together so the ink follows the wrapper's folds.
function printSleeve(image, pack) {
  const plate = document.createElement('canvas')
  plate.width = 1024
  plate.height = 1638
  const ctx = plate.getContext('2d')
  const gradient = (x, y, colors) => {
    const g = ctx.createLinearGradient(0, 0, x, y)
    colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color))
    return g
  }
  const metal = gradient(1024, 0, [pack.ink, pack.tint, pack.ink, pack.ink, pack.tint, pack.ink])
  const gold = gradient(916, 106, ['#b57030', '#fff2ab', '#fffeeb', '#c98434', '#fff5cb', '#d99f48', '#fff1ac'])
  ctx.fillStyle = metal
  ctx.fillRect(0, 0, 1024, 1638)
  ctx.drawImage(image, 0, 123, 1024, 1416)
  const fade = ctx.createLinearGradient(0, 968, 0, 1530)
  fade.addColorStop(0, 'transparent')
  fade.addColorStop(.75, '#040819a1')
  fade.addColorStop(1, '#040819e6')
  ctx.fillStyle = fade
  ctx.fillRect(0, 968, 1024, 569)
  ctx.fillStyle = gold
  for (const y of [109, 123, 148, 1512, 1533, 1543]) ctx.fillRect(0, y, 1024, y === 123 || y === 1533 ? 7 : 3)
  for (const [x, w] of [[24, 2], [995, 2]]) ctx.fillRect(x, 149, w, 1364)
  for (let i = 0; i < 1638; i += 6) {
    if (i > 102 && i < 1550) continue
    ctx.fillStyle = '#00052e52'
    ctx.fillRect(0, i, 1024, 2)
    ctx.fillStyle = '#ffffff5c'
    ctx.fillRect(0, i + 2, 1024, 2)
  }
  function star(x, y, r) {
    ctx.beginPath()
    ctx.moveTo(x, y - r)
    for (const [dx, dy] of [[.16, -.18], [.73, 0], [.16, .18], [0, 1], [-.16, .18], [-.73, 0], [-.16, -.18]]) ctx.lineTo(x + dx * r, y + dy * r)
    ctx.fill()
  }
  ctx.shadowColor = '#081026'
  ctx.shadowBlur = 13
  ctx.fillStyle = gold
  star(512, 1151, 78)
  ctx.strokeStyle = gold
  ctx.lineWidth = 5
  ctx.beginPath()
  ctx.ellipse(512, 1151, 92, 23, -.45, 0, Math.PI * 2)
  ctx.stroke()
  for (const side of [-1, 1]) {
    ctx.fillRect(512 + 101 * side, 1149, 213 * side, 3)
    star(512 + 336 * side, 1150, 19)
    star(512 + 367 * side, 1150, 10)
  }
  function lettering(text, font, y, space) {
    ctx.font = font
    ctx.textAlign = 'center'
    const glyphs = Array.from(text)
    const widths = glyphs.map(c => ctx.measureText(c).width)
    let x = (1024 - widths.reduce((a, b) => a + b, 0) - space * (glyphs.length - 1)) / 2
    glyphs.forEach((letter, i) => {
      ctx.fillText(letter, x + widths[i] / 2, y)
      x += widths[i] + space
    })
  }
  const type = ctx.createLinearGradient(0, 1244, 0, 1375)
  ;['#fff8cb', '#fffaee', '#ffeda0', '#d2984b', '#fff0ad'].forEach((c, i) => type.addColorStop(i / 4, c))
  ctx.fillStyle = type
  lettering('LUMORA', 'bold 169px Georgia, "Times New Roman", serif', 1365, 9)
  ctx.fillStyle = '#fff4c4'
  lettering(pack.en, 'bold 43px Georgia, serif', 1444, 14)
  ctx.shadowBlur = 0
  ctx.globalCompositeOperation = 'destination-out'
  ctx.beginPath()
  ctx.roundRect(398, 45, 228, 36, 18)
  ctx.fill()
  ctx.beginPath()
  ctx.arc(512, 46, 25, 0, 2 * Math.PI)
  ctx.fill()
  return plate
}

// Two connected meshes share a serrated edge. Dimensions use one pack width as a unit.
const foilGrid = (() => {
  const vertices = [], indices = []
  const W = 128, seam = .105
  const clamp = n => Math.min(1, Math.max(0, n))
  function height(x, y) {
    const edge = Math.min(x, 1 - x)
    const seal = Math.min(y - .078, .935 - y)
    const side = (x > .5 ? 1 : -1)
    const corner = Math.abs(seal)
    const wrinkle = Math.sin(51 * y + side * 11 * x) * Math.cos(129 * x + Math.sin(23 * y)) * .0028
      + Math.sin(100 * y + 33 * x) * .0014 + Math.sin(207 * x + 40 * y) * .001
    const fold = Math.cos(45 * edge + Math.sin(y * 13) + side) * .0075
      + .0036 * Math.sin(65 * (edge - corner * .67) + 2 * Math.sin(y * 13))
    const rim = Math.exp(-edge * 8)
    const cushion = .065 * (1 - Math.exp(-edge * 12)) * (1 - Math.exp(-Math.max(0, seal) * 24))
    return cushion + (fold * rim + wrinkle * (rim + Math.exp(-corner * 26))) * clamp(seal * 40)
      + .0029 * Math.sin(15 * x + Math.sin(y * 23)) + .004 * Math.sin(26 * x + 8 * y)
      + .0016 * Math.sin(67 * x - 10 * y) * clamp(-seal * 60)
  }
  function piece(start, end, rows, lid) {
    for (let j = 0; j <= rows; j++) {
      const y = start + (end - start) * j / rows
      for (let i = 0; i <= W; i++) {
        const x = i / W, delta = .001
        const dx = (height(x - delta, y) - height(x + delta, y)) / (delta * 2)
        const dy = (height(x, y + delta) - height(x, y - delta)) / (delta * 3.2)
        const n = vertices.length / 6
        vertices.push(x, y, dx, dy, height(x, y), lid)
        if (i && j) indices.push(n - W - 2, n - 1, n, n - W - 2, n, n - W - 1)
      }
    }
  }
  piece(seam, 1, 164, 0)
  piece(0, seam, 20, 1)
  return { vertices: new Float32Array(vertices), indices: new Uint16Array(indices) }
})()

const foilVertex = `#version 300 es
in vec2 uv;
in vec4 shape;
uniform vec4 motion;  // tear amount, direction, strip flight, unused
out vec2 tex;
out vec3 normal;
out float flap;
out float lift;
void main(){
  tex = uv;
  flap = shape.w;
  float edge = min(uv.x,1.-uv.x);
  float band = smoothstep(.078,.27,uv.y)*smoothstep(.065,.24,1.-uv.y);
  float x = uv.x + (.5-uv.x)*(.104*band + .005*sin(19.*uv.y)) + .00095*sin(uv.y*83.);
  float y = uv.y + .002*cos(uv.x*13.) + .0014*cos(uv.x*402.12)*(1.-smoothstep(0.,.02,min(uv.y,1.-uv.y)));
  y += .0013*sin(uv.x*357.)*(1.-smoothstep(0.,.013,abs(uv.y-.105)));
  float progress = motion.x - (.5 + motion.y*(uv.x-.5));
  lift = flap*max(0.,progress);
  float curl = lift*lift;
  float fly = motion.z*flap;
  x += motion.y*(.21*curl + .12*fly);
  y -= .21*lift + .043*curl + fly*(.26+.16*uv.x*motion.y);
  normal = vec3(shape.xy,1.);
  normal.x += motion.y*lift*1.9;
  normal.y += lift*.35 + .24*fly;
  gl_Position = vec4((x-.5)/.56,(.33-y)/.71,-shape.z,1.);
}`

const foilFragment = `#version 300 es
precision highp float;
uniform sampler2D surface;
uniform vec4 motion;
uniform vec2 light;
in vec2 tex;
in vec3 normal;
in float flap;
in float lift;
out vec4 outputColor;
void main() {
  vec4 print = texture(surface,tex);
  if(print.a < .02) discard;
  float rim = 1.-smoothstep(.005,.17,min(tex.x,1.-tex.x));
  float seal = 1.-smoothstep(.07,.11,min(tex.y,1.-tex.y));
  vec3 n = normalize(normal);
  vec3 l = normalize(vec3(light.x-.3,light.y+.52,1.));
  float shade = .84 + .22*dot(l,n);
  float x = tex.x + .34*tex.y + .23*n.x + .14*n.y;
  float diagonal = x - light.x*.58;
  float gloss = exp(-pow(abs(diagonal-.27)*23.,2.)) + .62*exp(-pow(abs(diagonal-1.06)*36.,2.));
  float highlight = pow(max(0.,dot(n,normalize(l + vec3(0.,0.,1.)))),43.);
  vec3 iridescence = .73 + .27*cos(vec3(.0,2.09,4.18)+diagonal*31.+n.x);
  float spec = gloss*(.14 + .4*rim + .25*seal) + highlight*(.09 + rim*.43 + seal*.6);
  spec += .38*pow(1.-n.z,1.5) + .06*seal*sin(tex.y*1715.);
  vec3 color = print.rgb*shade + iridescence*spec;
  color += vec3(.8,.91,1.)*smoothstep(.0,.6,lift)*(.2+.6*motion.z);
  float opacity = print.a*(1.-motion.z*flap);
  outputColor = vec4(color*opacity,opacity);
}`

function foilRenderer(canvas, plate) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true })
  if (!gl) return flatRenderer(canvas, plate)
  const program = gl.createProgram()
  for (const [type, source] of [[gl.VERTEX_SHADER, foilVertex], [gl.FRAGMENT_SHADER, foilFragment]]) {
    const shader = gl.createShader(type)
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader))
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program))
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, foilGrid.vertices, gl.STATIC_DRAW)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, foilGrid.indices, gl.STATIC_DRAW)
  for (const [attr, size, offset] of [['uv', 2, 0], ['shape', 4, 8]]) {
    const loc = gl.getAttribLocation(program, attr)
    gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 24, offset)
    gl.enableVertexAttribArray(loc)
  }
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, plate)
  gl.generateMipmap(gl.TEXTURE_2D)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  const light = gl.getUniformLocation(program, 'light')
  const motion = gl.getUniformLocation(program, 'motion')
  return (x, y, tear, direction, flight) => {
    gl.viewport(0, 0, canvas.width, canvas.height)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.uniform2f(light, x, y)
    gl.uniform4f(motion, tear, direction, flight, 0)
    gl.drawElements(gl.TRIANGLES, foilGrid.indices.length, gl.UNSIGNED_SHORT, 0)
  }
}

// Keep the split and the same touch interaction when WebGL is unavailable.
function flatRenderer(canvas, plate) {
  const ctx = canvas.getContext('2d')
  return (x, y, tear, direction, flight) => {
    const w = canvas.width / 1.12, h = canvas.height / 1.42
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.save()
    ctx.translate(w * .06, h * .38)
    ctx.drawImage(plate, 0, 172, 1024, 1466, 0, h * .105, w, h * .895)
    ctx.globalAlpha = 1 - flight
    ctx.translate(w * .5, -h * (.12 * tear + .29 * flight))
    ctx.rotate(.32 * tear * direction)
    ctx.drawImage(plate, 0, 0, 1024, 172, -w / 2, 0, w, h * .105)
    ctx.restore()
  }
}
