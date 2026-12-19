// Mystic Eye: модуль Wallpaper API v1
registerWallpaper(() => {
  const FS_SRC = `
precision highp float;
uniform vec2 res, gaze; uniform float time, open, glow, pupil, scale;
uniform vec3 cIn, cOut, cGlow;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*noise(p);p*=2.03;a*=.5;}return s;}
float lashes(float x,float h,float len,float n){
  float k=h/len; if(k<0.||k>1.) return 0.;
  float u=(x-x*k*.35-sign(x)*k*k*.025)*n;
  float id=floor(u), l=.55+.45*hash(vec2(id,n));
  float w=.24*(1.-k/l);
  return k<l ? smoothstep(w,w*.35,abs(fract(u)-.5)) : 0.;
}
void main(){
  vec2 p=(gl_FragCoord.xy-.5*res)/res.y/scale;
  float W=.43, q=clamp(1.-p.x*p.x/(W*W),0.,1.);
  float shut=-.06*q;
  float top=mix(shut,.205*pow(q,.8)+.012*p.x,open)+gaze.y*.25*q;
  float bot=mix(shut,-.16*pow(q,.95),open);
  float in_=smoothstep(-.002,.002,min(top-p.y,p.y-bot))*step(abs(p.x),W);

  // кожа: едва различимый объём и складка века
  float r=length(p*vec2(.8,1.35));
  vec3 col=vec3(.075,.05,.075)*exp(-r*r*7.)*(.7+.5*fbm(p*70.));
  col*=1.-.6*exp(-pow((p.y-.265*q-.015)*55.,2.))*q;
  col+=cGlow*.22*glow*exp(-abs(max(p.y-top,bot-p.y))*22.)*q;

  if(in_>0.){
    // склера
    vec3 s=vec3(.50,.47,.54)*(1.-.85*pow(abs(p.x)/W,2.));
    float vein=1.-abs(2.*fbm(p*vec2(17.,26.)+fbm(p*40.)*.8)-1.);
    s=mix(s,vec3(.35,.04,.12),pow(vein,14.)*smoothstep(.13,.34,abs(p.x))*.8);
    // радужка с перспективным сжатием
    vec2 d=p-gaze, n=normalize(gaze+1e-5);
    d+=n*dot(d,n)*dot(gaze,gaze)*6.;
    float R=.158, e=length(d)/R, a=atan(d.y,d.x);
    vec2 c=vec2(cos(a),sin(a));
    float fib=fbm(c*22.+e*2.5), fib2=fbm(c*48.-e*4.);
    vec3 iris=mix(cIn,cOut,smoothstep(.35,.85,e+(fib-.5)*.6));
    iris*=.15+1.5*fib*fib+.6*pow(fib2,3.);
    // светящиеся узоры: два кольца знаков и тонкая сеть
    float seg=step(.45,hash(vec2(floor((a+time*.05)*7.),1.)));
    float rune=smoothstep(.014,0.,abs(e-.72))*seg
             +smoothstep(.01,0.,abs(e-.57))*step(.6,fract((a-time*.08)*5.));
    float web=pow(1.-abs(2.*fbm(c*9.+e*7.)-1.),10.);
    iris+=mix(cOut,vec3(1.),.35)*(rune*.8+web*.35)*(.7+.3*sin(time*1.3+a*2.));
    iris*=1.-.85*smoothstep(.78,1.,e);
    // зрачок смещается чуть сильнее радужки: глубина
    float pe=length(d-gaze*.09)/R;
    iris+=cIn*exp(-pow((pe-pupil-.05)*14.,2.))*.6;
    iris*=smoothstep(pupil-.02,pupil+.025,pe+(fib2-.5)*.03);
    iris*=.8+.45*smoothstep(.9,-.6,d.y/R); // свет, прошедший сквозь роговицу
    s+=cOut*.18*glow*exp(-max(e-1.,0.)*5.);
    s=mix(iris*(.35+.65*glow),s,smoothstep(.95,1.04,e));
    // тень от век и блики роговицы (не двигаются вместе с радужкой)
    s*=mix(.18,1.,smoothstep(0.,.085,top-p.y))*mix(.55,1.,smoothstep(0.,.03,p.y-bot));
    vec2 h=p-gaze*.35-vec2(-.055,.058);
    s+=vec3(.9,.95,1.)*smoothstep(.028,.012,length(h*vec2(1.,1.4)));
    s+=vec3(.6,.7,.9)*smoothstep(.009,.003,length(p-gaze*.35-vec2(.062,-.045)));
    s+=vec3(.25,.3,.35)*exp(-pow((p.y-bot-.008)*220.,2.)); // влажный край
    col=mix(col,s,in_);
  }
  // кромки век и ресницы
  col=mix(col,vec3(.11,.055,.08),smoothstep(.009,.003,abs(p.y-top-.004))*step(abs(p.x),W));
  col+=cGlow*.25*glow*smoothstep(.004,0.,abs(p.y-top-.011))*q;
  float lu=lashes(p.x+.3*(p.y-top)*p.x,p.y-top,.105*sqrt(q)+.001,62.);
  float lu2=lashes(p.x+.013,p.y-top,.075*sqrt(q)+.001,79.);
  float ld=lashes(p.x,bot-p.y,.045*q+.001,70.);
  col=mix(col,vec3(.012,.008,.016),max(max(lu,lu2),ld*.8)*step(abs(p.x),W*.97));
  // мистическое свечение вокруг глаза
  col+=cGlow*glow*.11*exp(-length(p*vec2(1.,1.7))*4.5)*(1.-in_)*(.85+.15*sin(time*.9));
  col+=(hash(gl_FragCoord.xy)-.5)/255.;
  gl_FragColor=vec4(col,1.);
}`;
  let gl, canvas, U = {}, cfg = {}, t = 0, hold = false, squint = 0, cursor = { x: 0, y: 0 }, gaze, lids;
  const rgb = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16) / 255);
  const sh = (type, src) => {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  };
  return {
    initialize(ctx) {
      canvas = ctx.canvas;
      gl = canvas.getContext('webgl', { antialias: false, powerPreference: 'low-power' });
      const p = gl.createProgram();
      gl.attachShader(p, sh(gl.VERTEX_SHADER, 'attribute vec2 v;void main(){gl_Position=vec4(v,0,1);}'));
      gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS_SRC));
      gl.linkProgram(p); gl.useProgram(p);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      for (const n of ['res', 'gaze', 'time', 'open', 'glow', 'pupil', 'scale', 'cIn', 'cOut', 'cGlow']) U[n] = gl.getUniformLocation(p, n);
      gaze = Gaze(); lids = Lids();
    },
    applySettings(s) { cfg = s; },
    start() {}, stop() {}, onPause() {}, onResume() {},
    // интерактивные зоны: возвращаем зону с наивысшим приоритетом
    hitTest(x, y) { const k = cfg.size || 1; return Math.hypot(x / (.46 * k), y / (.24 * k)) < 1 ? 'eye' : null; },
    onMouseMove(x, y) { cursor = { x, y }; },
    onMouseDown(x, y, zone) { if (zone === 'eye') hold = true; },
    onMouseUp() { hold = false; },
    onMouseClick(x, y, zone) { if (zone === 'eye') lids.kick(); },
    update(dt) {
      t += dt;
      squint += ((hold ? 1 : 0) - squint) * Math.min(1, dt * (hold ? 3 : 6)); // зажмуривание медленнее открытия
      const iv = cfg.blink || 4.5;
      this.l = lids(t, { blinkMin: iv * .5, blinkMax: iv * 1.5 });
      const f = cfg.tracking === false ? 0 : this.l.awake;
      this.g = gaze({ x: cursor.x * f, y: cursor.y * f }, t, dt, cfg.speed || 1);
      this.near = Math.exp(-Math.hypot(cursor.x, cursor.y) * 4);
    },
    render() {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(U.res, canvas.width, canvas.height);
      gl.uniform2f(U.gaze, this.g.x, this.g.y);
      gl.uniform1f(U.time, t);
      gl.uniform1f(U.open, this.l.open * (1 - .93 * squint));
      gl.uniform1f(U.glow, this.l.glow * (cfg.glow ?? 1));
      gl.uniform1f(U.pupil, .34 + .015 * Math.sin(t * .7) + .07 * this.near);
      gl.uniform1f(U.scale, cfg.size || 1);
      gl.uniform3fv(U.cIn, rgb(cfg.inner || '#8c2df2'));
      gl.uniform3fv(U.cOut, rgb(cfg.outer || '#08b8b3'));
      gl.uniform3fv(U.cGlow, rgb(cfg.halo || '#4d59e6'));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() { gl.getExtension('WEBGL_lose_context')?.loseContext(); gl = null; }
  };
});
