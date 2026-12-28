// Общий рендер существ: объёмные капсулы в одном фрагментном шейдере + походка с постановкой лап
window.Creature = (() => {
  const N = 72;
  const FS = `
precision highp float;
uniform vec2 res, body, hit[3]; uniform float age[3], reach, web, time;
uniform vec4 A[${N}], B[${N}]; // A: начало, конец; B: радиусы, высота, материал
uniform vec3 base, mark, tint;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float line(float d,float w){return smoothstep(w,0.,abs(d));}
void main(){
  float px=1./res.y; vec2 p=(gl_FragCoord.xy-.5*res)*px;
  float grain=noise(p*260.);
  vec3 col=vec3(.035,.032,.036)*(.7+.5*noise(p*7.)+.25*grain);
  if(web<=0.){ // песок с рябью и камешками
    float dune=sin((p.x*.8+p.y*.5)*38.+noise(p*4.)*9.);
    col=vec3(.14,.092,.052)*(.55+.45*noise(p*9.)+.5*noise(p*190.)+.09*dune);
    col*=1.-.5*smoothstep(.76,.9,noise(p*75.)); col+=.07*smoothstep(.8,.95,noise(p*75.+vec2(.25,-.3)));
    col*=.45+.55*exp(-dot(p-body,p-body)*2.5);
  }
  col+=tint*.05*exp(-dot(p-body,p-body)*7.);
  if(web>0.){ // паутина
    float r=length(p), a=atan(p.y,p.x)/6.2831853*22.;
    float spoke=line((fract(a)-.5)*r*.2855,px*1.3);
    float sag=abs(fract(a)-.5);
    float ring=line((fract((r+.018*sag*sag*4.)*17.)-.5)/17.,px*1.2)*step(.05,r);
    col+=vec3(.32,.34,.38)*max(spoke,ring)*exp(-r*1.9)*web;
  }
  if(distance(p,body)<reach){
    float top=-1., cover=0., shade=0., mat=0., u=0., side=0.; vec3 n=vec3(0,0,1);
    for(int i=0;i<${N};i++){
      vec4 a=A[i], b=B[i]; if(b.x<=0.) continue;
      if(distance(p,(a.xy+a.zw)*.5)>.5*distance(a.xy,a.zw)+max(b.x,b.y)+.06) continue;
      vec2 ab=a.zw-a.xy, q=p-a.xy;
      float l=max(dot(ab,ab),1e-7), h=clamp(dot(q,ab)/l,0.,1.);
      float r=mix(b.x,b.y,h); vec2 d=q-ab*h; float dist=length(d);
      vec2 qs=q+vec2(-.022,.028); // тень на полу
      float hs=clamp(dot(qs,ab)/l,0.,1.);
      shade=max(shade,smoothstep(.022,-.008,length(qs-ab*hs)-mix(b.x,b.y,hs)));
      if(b.w>.5&&b.w<1.5) r*=1.+.4*(noise(p*520.)-.5); // щетинки
      float c=smoothstep(px,-px,dist-r);
      if(b.w<1.5){ // волоски по краю
        float id=floor(h*sqrt(l)*300.+dist*110.), side0=step(0.,q.x*ab.y-q.y*ab.x), rnd=hash(vec2(id,float(i)+side0*97.));
        float len=(b.w>.5?.011:.006)*rnd*step(.55,rnd);
        c=max(c,.6*step(dist,r+len)*step(r,dist)*step(.0008,h*(1.-h))); }
      if(c<=0.) continue;
      float k=min(dist/r,1.), z=b.z+r*sqrt(1.-k*k);
      cover=max(cover,c);
      if(z>top){ top=z; mat=b.w; u=h; side=(q.x*ab.y-q.y*ab.x)/sqrt(l)/r;
        n=normalize(vec3(d/max(dist,1e-6)*k, sqrt(1.-k*k)+.08)); }
    }
    col*=1.-.7*shade;
    if(cover>0.){
      vec3 L=normalize(vec3(-.45,.6,.65)), H=normalize(L+vec3(0,0,1));
      float g=noise(p*330.), dif=max(dot(n,L),0.), gloss=70., spec=.75;
      vec3 c=base*(.75+.5*noise(p*90.));
      c*=1.-.45*smoothstep(.82,1.,u)*step(mat,1.5); // суставы
      if(mat>.5&&mat<1.5){ c=mix(c,base*2.6+.03,step(.72,g)*.6); spec=.18; gloss=14.; }
      if(mat>1.5&&mat<2.5){ // брюшко вдовы с красными «песочными часами»
        float w=.12+.75*abs(u-.5);
        c=mix(c,mark,smoothstep(w,w-.12,abs(side))*step(.2,u)*step(u,.8)); spec=1.1; gloss=110.; }
      if(mat>2.5){ c=vec3(.006); spec=1.6; gloss=180.; }
      float bump=noise(p*150.);
      n=normalize(n+vec3(bump-noise(p*150.+vec2(.6,0)),bump-noise(p*150.+vec2(0,.6)),0)*(web>0.?.08:.55));
      n=normalize(n+vec3(g-.5,noise(p*330.+9.)-.5,0)*(mat<1.5?.35:.05));
      vec3 lit=c*(.22+1.15*dif)
        +vec3(.9,.93,1.)*spec*pow(max(dot(n,H),0.),gloss)
        +tint*.55*pow(1.-n.z,2.5)*max(dot(n.xy,vec2(.8,-.5)),0.); // контровой свет
      col=mix(col,lit,cover);
    }
  }
  for(int i=0;i<3;i++){ // трещины стекла
    float t=age[i]; if(t<0.) continue;
    vec2 d=p-hit[i]; float r=length(d), fade=smoothstep(9.,6.,t);
    if(r>.42) continue;
    float a=atan(d.y,d.x)/6.2831853+.5, k0=floor(r*30.), s=a*13.+(mix(hash(vec2(k0,float(i))),hash(vec2(k0+1.,float(i))),fract(r*30.))-.5)*.6;
    float id=mod(floor(s),13.), len=.09+.3*hash(vec2(id,float(i)+3.));
    float ray=line((fract(s)-.5)*r*.483,px*1.6)*step(r,len*min(t*12.,1.));
    float k=r*24.+hash(vec2(id,float(i)))*.9;
    float ring=line((fract(k)-.5)/24.,px*1.3)*step(.45,hash(vec2(floor(k),id)))*step(r,len*.55);
    float c=max(ray,ring)*fade;
    col=mix(col,vec3(.78,.86,.9),c*.75);
    col+=vec3(.5,.6,.65)*(exp(-r*r*2500.)*hash(floor(d*190.))+.05*step(.6,hash(vec2(id,floor(k))))*step(r,.08))*fade;
  }
  col*=1.-.45*dot(p,p)*.6;
  gl_FragColor=vec4(col+(hash(gl_FragCoord.xy)-.5)/255.,1);
}`;

  function renderer(canvas) {
    const gl = canvas.getContext('webgl', { antialias: false, powerPreference: 'low-power' });
    const sh = (type, src) => {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    };
    const p = gl.createProgram();
    gl.attachShader(p, sh(gl.VERTEX_SHADER, 'attribute vec2 v;void main(){gl_Position=vec4(v,0,1);}'));
    gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const u = n => gl.getUniformLocation(p, n);
    const U = Object.fromEntries(['res', 'body', 'hit', 'age', 'reach', 'web', 'time', 'A', 'B', 'base', 'mark', 'tint'].map(n => [n, u(n)]));
    const A = new Float32Array(N * 4), B = new Float32Array(N * 4);
    return {
      draw(parts, o) {
        B.fill(0);
        parts.slice(0, N).forEach(([a, b, ra, rb, z, m], i) => {
          A.set([a[0], a[1], b[0], b[1]], i * 4); B.set([ra, rb, z, m], i * 4);
        });
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.uniform2f(U.res, canvas.width, canvas.height);
        gl.uniform2fv(U.body, o.body); gl.uniform2fv(U.hit, o.hit); gl.uniform1fv(U.age, o.age);
        gl.uniform1f(U.reach, o.reach); gl.uniform1f(U.web, o.web || 0);
        gl.uniform4fv(U.A, A); gl.uniform4fv(U.B, B);
        gl.uniform3fv(U.base, o.base); gl.uniform3fv(U.mark, o.mark || [0, 0, 0]); gl.uniform3fv(U.tint, o.tint);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      },
      dispose() { gl.getExtension('WEBGL_lose_context')?.loseContext(); }
    };
  }

  // Тело идёт за курсором, поворачивается; лапы стоят на месте и переступают по очереди
  function walker(legs) {
    const s = { x: 0, y: 0, a: Math.PI / 2, v: 0, scale: 1, moving: false };
    const world = (f, l) => [s.x + (Math.cos(s.a) * f - Math.sin(s.a) * l) * s.scale,
                             s.y + (Math.sin(s.a) * f + Math.cos(s.a) * l) * s.scale];
    let feet = null;
    s.world = world;
    s.update = (dt, mouse, speed, keep) => {
      const dx = mouse.x - s.x, dy = mouse.y - s.y, d = Math.hypot(dx, dy);
      let turn = Math.atan2(dy, dx) - s.a;
      turn = Math.atan2(Math.sin(turn), Math.cos(turn));
      const go = d > keep * s.scale;
      if (go) s.a += Math.max(-2.4 * dt, Math.min(2.4 * dt, turn));
      const want = go && Math.abs(turn) < 1.2 ? Math.min(speed, (d - keep * s.scale) * 2) : 0;
      s.v += (want - s.v) * Math.min(1, dt * 5);
      s.x += Math.cos(s.a) * s.v * dt; s.y += Math.sin(s.a) * s.v * dt;
      if (!feet) feet = legs.map(g => ({ p: world(...g.foot), from: null, to: null, k: 1 }));
      s.moving = s.v > 0.005;
      feet.forEach((f, i) => {
        const g = legs[i];
        if (f.k < 1) {
          s.moving = true;
          f.k = Math.min(1, f.k + dt * (7 + s.v * 18));
          const e = f.k * f.k * (3 - 2 * f.k);
          f.p = [f.from[0] + (f.to[0] - f.from[0]) * e, f.from[1] + (f.to[1] - f.from[1]) * e];
          return;
        }
        const ideal = world(g.foot[0] + s.v * 0.12, g.foot[1]);
        const busy = feet.some((o, j) => o.k < 1 && legs[j].group !== g.group);
        if (!busy && Math.hypot(ideal[0] - f.p[0], ideal[1] - f.p[1]) > 0.045 * s.scale) {
          f.from = f.p; f.to = ideal; f.k = 0;
        }
      });
    };
    // обратная кинематика: колено по двум сегментам
    s.leg = (i, l1, l2) => {
      const g = legs[i], h = world(...g.hip), f = feet[i].p, k = s.scale;
      const dx = f[0] - h[0], dy = f[1] - h[1], a = l1 * k, b = l2 * k;
      const d = Math.min(a + b - 1e-4, Math.max(Math.abs(a - b) + 1e-4, Math.hypot(dx, dy)));
      const q = Math.atan2(dy, dx) + g.bend * Math.acos((a * a + d * d - b * b) / (2 * a * d));
      return { hip: h, knee: [h[0] + Math.cos(q) * a, h[1] + Math.sin(q) * a], foot: f, lift: Math.sin(Math.PI * feet[i].k) };
    };
    return s;
  }

  // Общая обвязка модуля
  function module(spec) {
    let r, w, cfg = {}, t = 0, mouse = { x: 0, y: 0 }, moved = 1, frame = 0, attack = 0;
    let hits = [], cv;
    return {
      initialize({ canvas }) { cv = canvas; r = renderer(canvas); w = walker(spec.legs); },
      applySettings(s) { cfg = s || {}; moved = 1; },
      onMouseMove(x, y) { if (x !== mouse.x || y !== mouse.y) moved = 1; mouse = { x, y }; },
      onMouseClick(x, y) {
        attack = 1; moved = 1;
        if (spec.cracks) hits = [...hits, { x, y, age: 0 }].slice(-3);
      },
      update(dt) {
        t += dt; w.scale = cfg.size || 1;
        attack = Math.max(0, attack - dt * 2.2); moved = Math.max(0, moved - dt);
        hits.forEach(h => (h.age += dt)); hits = hits.filter(h => h.age < 9);
        w.update(dt, mouse, spec.speed(cfg), spec.keep);
      },
      render() {
        const k = Math.min(1, 1080 / cv.height), resized = k < 1;
        if (resized) { cv.width = Math.round(cv.width * k); cv.height = Math.round(cv.height * k); }
        // 30 кадров/с в движении, 10 в покое: canvas хранит предыдущий кадр
        const busy = w.moving || attack || moved || hits.length;
        if (frame++ % (busy ? 2 : 6) && !resized) return;
        const hit = new Float32Array(6), age = new Float32Array([-1, -1, -1]);
        hits.forEach((h, i) => { hit.set([h.x, h.y], i * 2); age[i] = h.age; });
        r.draw(spec.parts(w, t, attack, mouse), { ...spec.look(cfg), body: [w.x, w.y], reach: spec.reach * w.scale, hit, age });
      },
      dispose() { r.dispose(); }
    };
  }
  const rgb = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16) / 255);
  return { module, rgb };
})();
