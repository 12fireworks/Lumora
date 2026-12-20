// Normalized [face x, face y, light source x, light source y] for each illustration.
const accents = {
  gpt:      {color:'#a1ffd3', normal:[.50,.23,.79,.37], special:[.52,.21,.14,.28]},
  wenxin:   {color:'#ffb19e', normal:[.53,.21,.38,.45], special:[.58,.19,.26,.23]},
  yuanbao:  {color:'#70faef', normal:[.72,.22,.22,.20], special:[.39,.21,.77,.40]},
  glm:      {color:'#94daff', normal:[.48,.21,.79,.69], special:[.55,.24,.29,.49]},
  gemini:   {color:'#d59aff', normal:[.56,.27,.69,.60], special:[.53,.24,.52,.56]},
  deepseek: {color:'#56dcff', normal:[.46,.33,.76,.13], special:[.54,.26,.29,.44]},
  kimi:     {color:'#abb9ff', normal:[.57,.26,.30,.66], special:[.49,.24,.85,.46]},
  qwen:     {color:'#deb1ff', normal:[.62,.23,.21,.24], special:[.51,.22,.79,.37]},
  claude:   {color:'#ff964d', normal:[.59,.23,.70,.55], special:[.62,.21,.20,.23]},
  bao:      {color:'#ffb956', normal:[.50,.24,.848,.317],special:[.59,.24,.17,.13]},
  grok:     {color:'#ff496e', normal:[.38,.26,.82,.21], special:[.48,.28,.75,.54]},
  minimax:  {color:'#ffcf77', normal:[.50,.30,.74,.44], special:[.47,.24,.61,.43]}
}

// The foreground is a transparent animated texture. The shader slides it past the distant scene.
function paintMotion(canvas, id, time) {
  const p = canvas.getContext('2d')
  const {color, special:[fx, fy, px, py]} = accents[id]
  const x = px*1000, y = py*1500, tau = 2*Math.PI, t = time + .35
  const {sin,cos} = Math
  p.save()
  p.scale(canvas.width/1000, canvas.height/1500)
  p.clearRect(0,0,1000,1500)
  p.fillStyle = '#fff4ca'
  p.strokeStyle = color
  p.lineWidth = 3
  p.lineCap = 'round'
  p.shadowColor = color
  p.shadowBlur = 5
  function star(a,b,r) {
    p.beginPath()
    p.moveTo(a,b-r)
    p.quadraticCurveTo(a+1,b-1,a+r*.72,b)
    p.quadraticCurveTo(a+1,b+1,a,b+r)
    p.quadraticCurveTo(a-1,b+1,a-r*.72,b)
    p.quadraticCurveTo(a-1,b-1,a,b-r)
    p.fill()
  }
  function arc(a,b,r,start=0,end=tau) {
    p.beginPath()
    p.arc(a,b,r,start,end)
    p.stroke()
  }
  function line(a,b,c,d) {
    p.beginPath()
    p.moveTo(a,b)
    p.lineTo(c,d)
    p.stroke()
  }

  if (id==='bao') {
    // Short-lived sparks leave a glowing trail, then fall under gravity.
    for (let i=0; i<42; i++) {
      const life = (t*1.35 + i*.618)%1, speed = 135 + (i*117)%265
      const vx = speed*cos(i*2.4), vy = speed*sin(i*2.4)-70
      const a = x+vx*life, b = y+vy*life+260*life*life
      p.globalAlpha = (1-life)**.65
      line(a,b,a-vx*.055,b-(vy+520*life)*.055)
      star(a,b,11*(1-life))
    }
    p.globalAlpha = 1
    star(x,y,44+12*sin(t*11))
  } else if (id==='grok') {
    p.translate(x,y)
    p.rotate(-.33)
    for (let i=0;i<12;i++) {
      const u=(t*.98+.618*i)%1
      const y0=(i%2?1:-1)*(50+i*27)
      p.globalAlpha = Math.sin(u*Math.PI)*.72
      p.strokeStyle = i%3?color:'#ffefce'
      p.lineWidth = i%3?3:1.6
      line(565-1580*u,y0,810-1580*u,y0)
      star(565-1580*u,y0,12)
    }
    p.globalAlpha=.96
    arc(0,0,133,-t*2.4,1.9-t*2.4)
    arc(0,0,139,1.95-t*2.4,3.01-t*2.4)
    star(133*cos(-t*2.4),133*sin(-t*2.4),22)
  } else if (id==='gemini') {
    p.translate(x,y)
    p.rotate(-.36)
    for (let i=0;i<3;i++) {
      p.rotate(.17)
      const phase = t*1.23*(i===1?-1:1)+i*2.1
      const radius = 191+i*31
      p.strokeStyle = i===1?'#fff2bb':i===2?'#7ffbff':color
      p.globalAlpha = .68
      p.beginPath()
      p.ellipse(0,0,radius,45+i*16,0,phase-1.7,phase)
      p.stroke()
      p.globalAlpha = 1
      star(radius*cos(phase),(45+i*16)*sin(phase),22)
    }
  } else if (id==='minimax') {
    // Music escapes from the violin and winds over the lower folds of silk.
    const wave = n => y + 196 + sin(n*.006-t*1.2)*78 + (650-n)*.28
    p.globalAlpha = .44
    for (let j=-2;j<=2;j++) {
      p.beginPath()
      for (let n=0;n<=1000;n+=10) p.lineTo(n,wave(n)+j*11)
      p.stroke()
    }
    p.globalAlpha = 1
    for (let i=0;i<8;i++) {
      const a = (i*140+t*78)%1110-50, b = wave(a)+sin(i*7)*25
      p.beginPath()
      p.ellipse(a,b,13,9,-.45,0,tau)
      p.fill()
      line(a+11,b,a+13,b-51)
      line(a+13,b-51,a+31,b-36)
    }
  } else if (id==='glm') {
    // Flight paths with a moving compass needle.
    p.translate(x,y)
    p.rotate(-.23)
    for (let i=0;i<3;i++) {
      p.globalAlpha = .76-i*.15
      p.setLineDash(i===1?[9,14]:[])
      p.lineDashOffset = -t*76
      arc(0,0,158+i*24,-3.8+t*.46,1.45+t*.46)
    }
    p.rotate(t*.46)
    p.setLineDash([])
    for (let i=0;i<32;i++) {
      p.rotate(tau/32)
      line(0,-171,0,i%4?-183:-201)
      if (!(i%8)) star(0,-206,23)
    }
  } else {
    for (let i=0;i<20;i++) {
      const u = (t*(.094+.016*(i%5)) + i*.618)%1
      const seed = i*2.399, r = 9+(i*7)%16
      const a = 500+418*cos(seed)+53*sin(t+seed), b = 1210-u*1200
      p.save()
      p.globalAlpha = Math.min(1,u*5,(1-u)*5)*.9
      if (id==='deepseek') {
        const radius = r*(1.4-u*.5)
        p.strokeStyle = '#88eaff'
        arc(a,b,radius)
        p.strokeStyle = '#fff'
        arc(a,b,radius*.74,3.6,4.53)
        if (!(i%3)) star(a+radius*.85,b,12)
      } else if (id==='yuanbao') {
        p.translate(a,1220-b)
        p.rotate(seed+t*.51)
        p.strokeStyle = '#e3fffd'
        for (let k=0;k<6;k++) {
          p.rotate(tau/6)
          line(0,0,0,r)
          line(0,r*.54,r*.25,r*.77)
          line(0,r*.54,-r*.25,r*.77)
        }
      } else if (id==='kimi') {
        p.translate(a,b)
        p.rotate(-.43+sin(t+seed)*.5)
        p.fillStyle = '#ffefcc'
        p.beginPath()
        p.arc(0,0,r,1.3,5.0)
        p.bezierCurveTo(-r*.55,-r*.22,-r*.6,r*.42,r*.27,r*.96)
        p.fill()
        star(r*.8,-r*.3,r*.49)
      } else if (id==='qwen') {
        p.translate(a,b)
        p.rotate(t*.57+seed)
        p.scale(.28+.72*Math.abs(cos(t+seed)),1)
        p.beginPath()
        p.moveTo(0,-r*1.6)
        p.lineTo(r,0)
        p.lineTo(0,r*1.6)
        p.lineTo(-r,0)
        p.closePath()
        p.fillStyle = i%2?'#d7a6ffb0':'#90efff99'
        p.fill()
        p.strokeStyle = '#fff1ff'
        p.stroke()
        line(0,-r*1.6,0,r*1.6)
      } else if (id==='gpt') {
        p.translate(a,b)
        p.rotate(.55*sin(t+seed))
        p.scale(.24+.76*Math.abs(cos(t*4.6+seed)),1)
        p.fillStyle = i%2?'#b0ffde':'#fff3b3'
        for (let side of [-1,1]) {
          p.beginPath()
          p.moveTo(0,0)
          p.bezierCurveTo(side*r*2.4,-r*3,side*r*2.3,-r*.25,side*r*.7,1)
          p.bezierCurveTo(side*r*1.7,r*.9,side*r*.23,r*1.26,0,0)
          p.fill()
        }
      } else if (id==='claude') {
        p.translate(a,b)
        p.rotate(.58*sin(seed+t))
        p.scale(.75,1+.27*sin(t*7+seed))
        p.fillStyle = '#ff9738'
        p.beginPath()
        p.moveTo(0,r*.8)
        p.bezierCurveTo(-r*1.3,0,r*.3,-r*1.3,-r*.24,-r*2.2)
        p.bezierCurveTo(r,-r*.4,r*.8,r*.39,0,r*.8)
        p.fill()
        star(0,0,r*.76)
      } else if (id==='wenxin') {
        p.translate(a,1220-b)
        p.rotate(seed+t*1.4)
        p.scale(.45+.55*Math.abs(sin(t+seed)),1)
        p.fillStyle = '#ffafc6'
        p.beginPath()
        p.moveTo(0,r*1.45)
        p.bezierCurveTo(-r,-r*.3,-r,-r*1.7,0,-r)
        p.bezierCurveTo(r,-r*1.7,r,-r*.3,0,r*1.45)
        p.fill()
        p.strokeStyle = '#fff1f5'
        line(0,r*1.35,0,0)
      }
      p.restore()
    }
  }
  p.restore()
  // Keep eyes and expression clear in the CSS fallback too.
  p.save()
  p.globalCompositeOperation = 'destination-out'
  const cx = fx*canvas.width, cy = fy*canvas.height
  const mask = p.createRadialGradient(cx,cy,38,cx,cy,116)
  mask.addColorStop(0,'#000')
  mask.addColorStop(1,'transparent')
  p.fillStyle = mask
  p.fillRect(cx-116,cy-116,232,232)
  p.restore()
}

// The orbits stay behind both sides of a special card.
function paintHalo(p, box, color, t, yaw, pitch) {
  const light = 1 - .22 * Math.sin(yaw) ** 2
  const flash = Math.exp(-(((t-.36)*3.6)**2))
  const radius = box.width * (.88 + flash*.17)
  p.save()
  p.translate(box.left + box.width/2, box.top + box.height/2)
  p.lineWidth = .9
  for (const side of [-1,1]) {
    const a = .39 * side + .12*Math.sin(yaw)
    const depth = .30 + side * .09*Math.sin(pitch)
    p.save()
    p.rotate(a)
    p.strokeStyle = side===1 ? '#ffe6a5' : color
    p.globalAlpha = light*(.24+flash*.44)
    p.beginPath()
    p.ellipse(0,0,radius,radius*depth,0,0,Math.PI*2)
    p.stroke()
    p.shadowBlur = 9
    p.shadowColor = color
    for (let i=0;i<19;i++) {
      const phase = i*2*Math.PI/19 + side*t*.27
      const x = radius*Math.cos(phase), y = radius*depth*Math.sin(phase)
      const r = (i%4?1.35:4.5) + 2*flash
      p.globalAlpha = light*(.54+.32*Math.sin(t*2+i))
      p.fillStyle = '#ffefca'
      p.beginPath()
      p.moveTo(x-r,y)
      p.lineTo(x,y-r*1.52)
      p.lineTo(x+r,y)
      p.lineTo(x,y+r*1.52)
      p.fill()
    }
    p.restore()
  }
  p.restore()
}
