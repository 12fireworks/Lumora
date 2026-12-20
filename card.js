// Width is 2 units, so the half-depth is also the thickness-to-width ratio.
const halfDepth = .006
function makeCard() {
  const mesh = [], rim = []
  function put([x,y], z, material) {
    const u = .5 + (material === 1 ? -x : x) / 2
    mesh.push(x, y, z, u, .5 - y / 3, material)
  }
  for (let quadrant = 0; quadrant < 4; quadrant++) {
    const cx = [1,-1,-1,1][quadrant] * .9
    const cy = [1,1,-1,-1][quadrant] * 1.4
    for (let i = 0; i <= 12; i++) {
      const angle = (quadrant + i/12) * Math.PI/2
      rim.push([cx+.1*Math.cos(angle), cy+.1*Math.sin(angle)])
    }
  }
  rim.forEach((a,i) => {
    const b = rim[(i+1) % rim.length]
    for (const p of [[0,0],a,b]) put(p, halfDepth, 0)
    for (const p of [[0,0],b,a]) put(p, -halfDepth, 1)
    put(a, -halfDepth, 2); put(b, -halfDepth, 2); put(a, halfDepth, 2)
    put(a, halfDepth, 2); put(b, -halfDepth, 2); put(b, halfDepth, 2)
  })
  return new Float32Array(mesh)
}

// Lettering is printed separately so the ink can catch the light above the artwork.
function printFrame({name, title, serial, foil}) {
  const layer = document.createElement('canvas')
  layer.width = 1024
  layer.height = 1536
  const p = layer.getContext('2d')
  const shade = p.createLinearGradient(0,975,0,1520)
  shade.addColorStop(0,'transparent')
  shade.addColorStop(.6,'#091127be')
  shade.addColorStop(1,'#040c1afa')
  p.fillStyle=shade
  p.fillRect(0,975,1024,561)
  const gold=p.createLinearGradient(40,50,990,1460)
  ;['#df973a','#fff2b0','#d69a49','#ffedb0','#fff8d6','#dfa348'].forEach((c,i)=>gold.addColorStop(i/5,c))
  p.strokeStyle=gold
  p.lineWidth=12
  p.beginPath()
  p.roundRect(6,6,1012,1524,45)
  p.stroke()
  p.lineWidth=3
  p.beginPath()
  p.roundRect(34,34,956,1468,32)
  p.stroke()
  function diamond(x,y,size) {
    p.beginPath()
    p.moveTo(x,y-size)
    p.quadraticCurveTo(x+size*.13,y-size*.12,x+size*.77,y)
    p.quadraticCurveTo(x+size*.13,y+size*.12,x,y+size)
    p.quadraticCurveTo(x-size*.13,y+size*.12,x-size*.77,y)
    p.quadraticCurveTo(x-size*.13,y-size*.12,x,y-size)
    p.fill()
  }
  p.fillStyle=gold
  for(const dx of [0,1024]) for(const dy of [0,1536]) {
    p.save()
    p.translate(dx,dy)
    p.scale(dx?-1:1,dy?-1:1)
    p.beginPath()
    p.moveTo(33,113)
    p.quadraticCurveTo(105,100,113,33)
    p.stroke()
    diamond(63,63,18)
    if (foil) {
      p.lineWidth=4
      p.beginPath()
      p.moveTo(18,292)
      p.bezierCurveTo(112,118,16,125,232,23)
      p.moveTo(292,18)
      p.bezierCurveTo(118,112,125,16,23,232)
      p.stroke()
      diamond(41,188,12)
      diamond(188,41,12)
    }
    p.restore()
  }
  p.textAlign='center'
  p.fillStyle=foil?gold:'#101732ef'
  p.beginPath()
  p.moveTo(64,17); p.lineTo(165,17); p.lineTo(165,153)
  p.lineTo(114.5,130); p.lineTo(64,153); p.closePath()
  p.fill(); p.stroke()
  p.fillStyle=foil?'#2e1425':gold
  p.font='bold 46px Georgia, serif'
  p.fillText(serial,114,foil?81:101)
  if (foil) {
    p.font='bold 25px Georgia, serif'
    p.fillText('S P',114,115)
  }
  p.fillStyle=gold
  diamond(512,1200,foil?37:23)
  for(const side of [-1,1]){
    if (foil) diamond(512+side*59,1200,22)
    diamond(512+side*351,1200,14)
    p.fillRect(512+side*100,1199,side*225,2)
    p.fillRect(512+side*129,1208,side*148,1)
  }
  p.shadowColor='#090920';p.shadowBlur=12
  const serif='"Noto Serif SC","Songti SC",STSong,SimSun,serif'
  p.font='bold 104px Georgia, '+serif
  p.fillStyle='#fff6d5'
  p.fillText(name.length===2?[...name].join(' '):name,512,1352,838)
  p.font='500 48px '+serif
  p.fillStyle='#ffe29d'
  p.fillText([...title].join(' '),512,1442)
  return layer
}

function buildCardRenderer(gl) {
  const vert = `#version 300 es
  layout(location=0) in vec3 point;
  layout(location=1) in vec2 paper;
  layout(location=2) in float material;
  uniform vec2 angle, fit;
  out vec2 uv;
  out vec3 normal, surface, eye;
  flat out int kind;
  void main(){
    float c=cos(angle.x), s=sin(angle.x), a=cos(angle.y), b=sin(angle.y);
    mat3 yaw=mat3(c,0.,-s, 0.,1.,0., s,0.,c);
    mat3 pitch=mat3(1.,0.,0., 0.,a,b, 0.,-b,a);
    mat3 rot=pitch*yaw;
    surface=rot*point;
    normal=rot[2];
    eye=transpose(rot)*vec3(0.,0.,6.8);
    uv=paper;
    kind=int(material);
    float w=1.-surface.z/6.8;
    gl_Position=vec4(surface.xy*fit,-surface.z*.28,w);
  }`
  const frag = `#version 300 es
  precision highp float;
  in vec2 uv;
  in vec3 normal,surface,eye;
  flat in int kind;
  uniform sampler2D city,person,lettering,chart,crest,motion;
  uniform int motif;
  uniform vec2 focusPoint, lightPoint;
  uniform vec3 accent;
  uniform bool special;
  uniform float time;
  out vec4 pixel;
  const vec3 warm=vec3(1.,.79,.44);
  float sq(float x){return x*x;}
  float band(float x,float softness){return exp(-sq(x/softness));}
  float hash(vec2 p){
    vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
  }
  vec3 rainbow(float t){return .66+.34*cos(vec3(0.,2.094,4.189)+t);}
  float glints(vec2 coord, float sweep){
    vec2 p=coord*vec2(24.,36.);
    vec2 tile=floor(p);
    float seed=hash(tile);
    vec2 delta=fract(p)-.21-.58*vec2(seed,hash(tile+13.3));
    float spark=pow(max(0.,cos(6.283*seed+1.85*time+10.*sweep)),9.);
    vec2 d=abs(delta);
    float dotLight=exp(-dot(d,d)*170.);
    float rays=exp(-min(d.x,d.y)*70.-max(d.x,d.y)*8.);
    return step(.77,seed)*spark*(dotLight*.96+rays*1.44);
  }
  vec3 metal(vec3 r,vec3 n,vec3 v){
    float f=pow(max(0.,1.-abs(dot(v,n))),3.);
    float u=r.x*.76+r.y*.4+r.z*.25;
    float key=band(u-.18,.25)+.78*band(r.y-.75,.15);
    float line=band(u+.49,.035)+band(u-.69,.06)+band(u-.04,.02);
    vec3 col=vec3(.46,.23,.064)+warm*(.27+key*.59+line*.72);
    return col+vec3(.37,.47,.76)*(band(r.y+.36,.31)*.63+f*.52);
  }
  // Trace the printed sky, gilded sidewall and raised enamel at different depths.
  float inside(vec2 p){
    return step(max(abs(p.x-.5),abs(p.y-.5)),.5);
  }
  vec3 reversePrint(){
    vec2 tilt=-eye.xy/6.8;
    vec2 p=uv*vec2(1.,1.5);
    vec2 q=(p-vec2(.11,.225))/.78;
    float sweep=dot(tilt,vec2(.93,.42))+.14*sin(time*.88);
    float beam=dot(uv,vec2(.83,.67))-.62+sweep;
    float shine=band(beam,.093)+.44*band(beam-.14,.021);
    vec3 sky=texture(chart,uv).rgb;
    float stars=glints(uv+vec2(.17,.28),sweep*.34);
    if(motif==0){
      float pond=band(uv.y-.84,.072)*band(uv.x-.5,.34);
      sky+=vec3(.45,1.,.82)*pond*sky.g*(.16+.15*sin(510.*uv.y+sin(43.*uv.x)-time*3.));
      sky+=stars*vec3(1.,.93,.48);
    }else if(motif==1){
      vec2 orbit=(q-.5)*vec2(.87,1.);
      float arc=band(length(orbit)-.465,.002);
      float a=dot(orbit,vec2(cos(time*.73),sin(time*.73)));
      sky+=vec3(.74,.66,1.)*(arc*(.12+.8*smoothstep(.37,.46,a))+stars);
    }else{
      vec2 sun=p-vec2(.506,1.217);
      float rays=.5+.5*cos(18.*atan(sun.x,-sun.y)+.75*sin(time));
      sky+=warm*(.14*rays*exp(-length(sun)*4.5)+stars);
    }
    vec2 castAt=q-vec2(.014,.032)+tilt*.018;
    sky*=1.-.63*inside(castAt)*textureLod(crest,castAt,4.6).a;
    vec2 at=q+tilt*.087;
    vec4 jewel=texture(crest,at);
    vec2 slope=vec2(
      textureOffset(crest,at,ivec2(-1,0)).g-textureOffset(crest,at,ivec2(1,0)).g,
      textureOffset(crest,at,ivec2(0,-1)).g-textureOffset(crest,at,ivec2(0,1)).g);
    vec3 n=normalize(vec3(slope*.82+(at-.5)*.5,1.));
    vec3 v=normalize(vec3(tilt,-eye.z/6.8)-vec3((p-vec2(.5,.75))/3.4,0.));
    vec3 ray=reflect(-v,n);
    vec3 gold=metal(ray,n,v);
    vec2 rim=at-tilt*.013;
    float edge=texture(crest,rim).a*inside(rim);
    sky=mix(sky,gold*.62,edge);
    float gilt=smoothstep(.06,.33,jewel.r-jewel.b)*smoothstep(.21,.73,jewel.g);
    float facet=band(beam+ray.y*.12,.054);
    vec3 enamel=jewel.rgb*(.79+.17*n.z);
    enamel+=gilt*(gold*.26-jewel.rgb*.25+warm*shine*.18);
    enamel+=rainbow(beam*15.+ray.x*3.)*(.14*facet+.072*shine)*(1.-.7*gilt);
    enamel+=glints(at,sweep)*vec3(1.,.95,.8)*.74;
    return mix(sky,enamel,jewel.a*inside(at))+vec3(1.,.93,.78)*shine*.038;
  }
  void main(){
    if(kind==1){
      pixel=vec4(reversePrint(),1.);
      return;
    }
    if(kind==2){
      pixel=vec4(.84,.73,.55,1.);
      return;
    }
    // The front print layers move within the same thin silhouette.
    vec3 n=normalize(normal);
    vec3 v=normalize(vec3(0.,0.,6.8)-surface);
    vec3 r=reflect(-v,n);
    vec3 gold=metal(r,n,v);
    float sweep=r.x*.66+r.y*.27;
    float beam=uv.x*.77+uv.y*.49+sweep;
    float hot=band(beam-.51,.089)+.4*band(beam-1.33,.035);
    vec3 prism=rainbow(beam*14.+r.y*2.);
    vec2 ray=vec2(eye.x,-eye.y)/(max(eye.z,0.)+2.4);
    vec2 shift=ray/(1.+length(ray));
    vec2 farUV=(uv-.5)*.78+.5-shift*vec2(.14,.092)*(special?1.13:.96);
    vec3 farColor=texture(city,farUV).rgb;
    vec4 girl=texture(person,uv);
    float shadow=texture(person,uv+shift*.035-vec2(.006,.009)).a;
    farColor*=vec3(.81,.85,.93)*(1.-.3*shadow);
    farColor+=warm*glints(farUV*.8,time*.012)*.62;
    vec3 base=mix(farColor,girl.rgb,girl.a);
    vec4 ink=texture(lettering,uv);
    float face=1.-smoothstep(.085,.227,length((uv-focusPoint)*vec2(1.,1.5)));
    float gilded=smoothstep(.42,.94,ink.r)*ink.a;
    float weave=hash(floor(uv*vec2(450.,675.)));
    float foil=hot*(.62+.46*weave)+.10*sin(beam*21.)+.13;
    float border=1.-smoothstep(.0,.09,min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y)));
    vec3 color=base*(.95+.055*max(n.z,0.));
    vec2 lamp=(uv-lightPoint)*vec2(1.,1.5);
    float pulse=.48+.52*cos(time*2.1);
    float fold=band(lamp.x+.45*lamp.y+.13*sweep,.023)*exp(-sq(length(lamp)/.11));
    color+=mix(warm,accent,.61)*((.12+.077*pulse)*exp(-length(lamp)*7.)+.21*fold);
    if(special){
      // A shallow, angle-sensitive diffraction pattern in the margins.
      float azimuth=atan(lamp.y,lamp.x);
      float rings=sin(length(lamp)*118.-time*1.7+3.*sin(azimuth*5.+sweep*4.));
      float wave=band(fract(beam*.68-time*.16)-.5,.045);
      float emboss=smoothstep(.3,.94,rings)*(.20+hot*.38)*(border+.21);
      vec3 shine=rainbow(azimuth*3.+beam*18.+time*.62);
      color+=shine*(emboss+wave*(.09+.09*border))*(1.-face);
      vec4 trail=texture(motion,uv+shift*vec2(.035,.023));
      color=mix(color,min(vec3(1.),color*.36+trail.rgb),trail.a*(1.-.88*face));
    }
    color=mix(color,ink.rgb,ink.a);
    color=mix(color,gold*.51+ink.rgb*.63,gilded*.73);
    color+=prism*foil*(.22+.25*border)*(1.-.91*face)*(special?1.10:.64);
    float grain=step(.976,weave)*band(fract(hash(floor(uv*136.))*4.+beam*2.)-.5,.065);
    color+=(grain*.68+glints(uv,sweep))*(1.-face)*(.6*warm+.26*prism)*(special?1.12:.60);
    pixel=vec4(color,1.);
  }`
  const program=gl.createProgram()
  for(const [type,text] of [[gl.VERTEX_SHADER,vert],[gl.FRAGMENT_SHADER,frag]]){
    const shader=gl.createShader(type)
    gl.shaderSource(shader,text)
    gl.compileShader(shader)
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader))
    gl.attachShader(program,shader)
  }
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program))
  gl.useProgram(program)
  const mesh=makeCard()
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER,mesh,gl.STATIC_DRAW)
  for(const [location,width,offset] of [[0,3,0],[1,2,3],[2,1,5]]) {
    gl.enableVertexAttribArray(location)
    gl.vertexAttribPointer(location,width,gl.FLOAT,false,24,offset*4)
  }
  const uniform=name=>gl.getUniformLocation(program,name)
  // Reuse one context and one set of textures as cards are inspected.
  const layers=['city','person','lettering','chart','crest','motion']
  layers.forEach((name,unit)=>{
    gl.activeTexture(gl.TEXTURE0+unit)
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,name==='motion'?gl.LINEAR:gl.LINEAR_MIPMAP_LINEAR)
    gl.uniform1i(uniform(name),unit)
  })
  gl.enable(gl.DEPTH_TEST)
  const angle=uniform('angle'), fit=uniform('fit'), time=uniform('time')
  return {
    load(images, print, accent) {
      layers.forEach((name,unit)=>{
        gl.activeTexture(gl.TEXTURE0+unit)
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,images[name])
        if (name!=='motion') gl.generateMipmap(gl.TEXTURE_2D)
      })
      gl.uniform1i(uniform('motif'),series.indexOf(print.pack))
      gl.uniform1i(uniform('special'),Number(print.foil))
      const [x,y,lx,ly]=print.foil?accent.special:accent.normal
      gl.uniform2f(uniform('focusPoint'),x,y)
      gl.uniform2f(uniform('lightPoint'),lx,ly)
      gl.uniform3fv(uniform('accent'),accent.color.match(/\w\w/g).map(hex=>parseInt(hex,16)/255))
    },
    draw(yaw,pitch,stamp,width,update) {
      const canvas=gl.canvas
      if (update) gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,update)
      gl.viewport(0,0,canvas.width,canvas.height)
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
      gl.uniform2f(angle,yaw,pitch)
      gl.uniform1f(time,stamp)
      gl.uniform2f(fit,width/canvas.clientWidth,width/canvas.clientHeight)
      gl.drawArrays(gl.TRIANGLES,0,mesh.length/6)
    }
  }
}
