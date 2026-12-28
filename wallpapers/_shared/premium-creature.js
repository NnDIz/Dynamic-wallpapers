// Premium ray-marched 3D renderer for the built-in creature wallpapers.
window.PremiumCreature=(()=>{
const VS='attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const FS=\`
precision highp float;
uniform vec2 res,mouse;uniform float time,attack,size;uniform vec3 tint;uniform int kind;
float H(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float E(vec3 p,vec3 r){float a=length(p/r),b=length(p/(r*r));return a*(a-1.)/max(b,.0001);}
float S(vec3 p,float r){return length(p)-r;}
float C(vec3 p,vec3 a,vec3 b,float r){vec3 q=p-a,v=b-a;return length(q-v*clamp(dot(q,v)/max(dot(v,v),.00001),0.,1.))-r;}
float T(vec3 p,vec2 r){return length(vec2(length(p.xy)-r.x,p.z))-r.y;}
vec2 U(vec2 a,vec2 b){return a.x<b.x?a:b;}
mat2 R(float a){return mat2(cos(a),-sin(a),sin(a),cos(a));}
vec2 scene(vec3 p){
 vec2 d=vec2(8.,0.);p.xy-=clamp(mouse,vec2(-1.),vec2(1.))*vec2(.25,.18);p.xy=R(-atan(mouse.y,mouse.x)*.08)*p.xy; p.xy/=max(size,.5);
 if(kind==0){
 d=U(d,vec2(E(p-vec3(-.29,0.,0.),vec3(.34,.25,.20)),1.));d=U(d,vec2(E(p-vec3(.16,0.,.025),vec3(.20,.15,.14)),1.));
 for(int i=0;i<8;i++){float s=i<4?1.:-1.,n=mod(float(i),4.),x=.10-n*.105,w=sin(time*5.+float(i)*1.7)*.025;vec3 h=vec3(x,s*.105,0.),k=vec3(x+(n<2.?.14:-.16),s*.25,.015),f=vec3(x+(n<2.?.25:-.28)+w,s*.40,-.02);d=U(d,vec2(C(p,h,k,.025),3.));d=U(d,vec2(C(p,k,f,.016),3.));d=U(d,vec2(S(p-k,.03),3.));}
 for(int i=0;i<4;i++){float s=mod(float(i),2.)<.5?-1.:1.;d=U(d,vec2(S(p-vec3(.275,s*(.05+float(i)/4.*.04),.145),.02),4.));}
 d=U(d,vec2(C(p,vec3(.28,-.03,.07),vec3(.34,-.055,.10),.012),3.));d=U(d,vec2(C(p,vec3(.28,.03,.07),vec3(.34,.055,.10),.012),3.));
 }else if(kind==1){
 d=U(d,vec2(E(p,vec3(.23,.20,.15)),1.));for(int i=0;i<5;i++){float x=-.09-float(i)*.065;d=U(d,vec2(E(p-vec3(x,0.,.015),vec3(.052,.19-float(i)*.012,.15)),2.));}
 d=U(d,vec2(E(p-vec3(.19,0.,.015),vec3(.19,.15,.13)),1.));
 for(int i=0;i<8;i++){float s=i<4?1.:-1.,n=mod(float(i),4.),x=.08-n*.09,w=sin(time*4.+float(i))*.02;vec3 h=vec3(x,s*.12,0.),k=vec3(x+(n<2.?.11:-.13),s*(.24+w),0.),f=vec3(x+(n<2.?.2:-.22)+w,s*.36,-.02);d=U(d,vec2(C(p,h,k,.024),3.));d=U(d,vec2(C(p,k,f,.015),3.));}
 for(int i=0;i<2;i++){float s=i==0?-1.:1.;vec3 a=vec3(.27,s*.1,.02),b=vec3(.4,s*.2,.04),c=vec3(.49,s*.24,.05);d=U(d,vec2(C(p,a,b,.04),2.));d=U(d,vec2(E(p-c,vec3(.1,.06,.06)),2.));d=U(d,vec2(C(p,c+vec3(.03,s*.03,0.),c+vec3(.17,s*.1,0.),.013),3.));}
 float q=sin(clamp(attack,0.,1.)*3.14159);vec3 a=vec3(-.18,.1,.02),b=vec3(-.34,.22,.03),c=vec3(-.43,.41,.04),e=mix(vec3(-.34,.61,.05),vec3(-.16,.55,.15),q),f=mix(vec3(-.12,.67,.07),vec3(.18,.5,.22),q),g=mix(vec3(-.035,.61,.08),vec3(.37,.43,.26),q);d=U(d,vec2(C(p,a,b,.045),2.));d=U(d,vec2(C(p,b,c,.04),2.));d=U(d,vec2(C(p,c,e,.035),2.));d=U(d,vec2(C(p,e,f,.03),2.));d=U(d,vec2(C(p,f,g,.024),2.));d=U(d,vec2(S(p-g,.04),2.));d=U(d,vec2(C(p,g,g+vec3(.12,-.08,.08),.008),4.));
 }else{
 vec3 a=vec3(0.,.39,.02),b=vec3(-.34,-.27,.02),c=vec3(.34,-.27,.02);d=U(d,vec2(C(p,a,b,.035),2.));d=U(d,vec2(C(p,b,c,.035),2.));d=U(d,vec2(C(p,c,a,.035),2.));d=U(d,vec2(S(p-a,.05),2.));d=U(d,vec2(S(p-b,.05),2.));d=U(d,vec2(S(p-c,.05),2.));d=U(d,vec2(T(vec3(R(time*.2)*p.xy,p.z),vec2(.30,.009)),5.));d=U(d,vec2(E(p-vec3(0.,0.,.1),vec3(.19,.125,.1)),1.));vec2 e=clamp(mouse*.035,vec2(-.035),vec2(.035));d=U(d,vec2(E(p-vec3(e,.185),vec3(.132,.08,.035)),4.));d=U(d,vec2(S(p-vec3(e,.218),.047),6.));d=U(d,vec2(S(p-vec3(e+vec2(-.018,.022),.251),.012),7.));for(int i=0;i<3;i++){float t=time*(.55+float(i)*.12)+float(i)*2.094;d=U(d,vec2(S(p-vec3(cos(t)*.49,sin(t)*.49,.04),.018),5.));}
 }return d;
}
vec3 N(vec3 p){float e=.0015;return normalize(vec3(scene(p+vec3(e,0,0)).x-scene(p-vec3(e,0,0)).x,scene(p+vec3(0,e,0)).x-scene(p-vec3(0,e,0)).x,scene(p+vec3(0,0,e)).x-scene(p-vec3(0,0,e)).x));}
vec3 M(vec3 p,float id){if(id<1.5){if(kind==0){vec3 c=vec3(.018,.021,.032);float z=smoothstep(.055,.018,abs(p.y+.015))*smoothstep(-.46,-.39,p.x)*(1.-smoothstep(-.27,-.20,p.x))*smoothstep(-.20,-.13,p.z);return mix(c,vec3(.75,.018,.035),z*.9);}return kind==1?vec3(.12,.047,.018):vec3(.55,.32,.08);}if(id<2.5)return kind==0?vec3(.12,.012,.024):vec3(.55,.22,.05);if(id<3.5)return kind==0?vec3(.035,.04,.055):vec3(.22,.11,.045);if(id<4.5)return kind==2?vec3(.95,.84,.58):vec3(.95,.12,.065);if(id<5.5)return tint*1.8;if(id<6.5)return vec3(.045,.018,.012);return vec3(1.,.95,.8);}
vec3 BG(vec2 uv){float r=length(uv);vec3 c=mix(vec3(.008,.011,.021),vec3(.025,.018,.043),smoothstep(.9,0.,r));c+=tint*exp(-r*2.8)*.07;vec2 cell=floor(uv*90.);c+=vec3(.6,.7,.9)*step(.997,H(cell))*(.55+.45*sin(time*1.6+H(cell)*8.));if(kind==0){float a=atan(uv.y,uv.x),w=abs(sin(a*12.+r*2.))+abs(sin(r*35.));c+=vec3(.22,.15,.31)*smoothstep(1.96,2.,w)*exp(-r*1.7)*.15;}if(kind==2){float z=smoothstep(.012,0.,abs(r-.67+.018*sin(atan(uv.y,uv.x)*3.+time)));c+=tint*z*.12;}return c;}
void main(){vec2 uv=(gl_FragCoord.xy-.5*res)/res.y;vec3 col=BG(uv),ro=vec3(0.,0.,3.25),rd=normalize(vec3(uv*1.02,-2.7)),p=ro;float t=0.,id=0.;for(int i=0;i<64;i++){p=ro+rd*t;vec2 h=scene(p);if(h.x<.0015){id=h.y;break;}t+=max(h.x*.78,.004);if(t>6.)break;}if(id>0.&&t<6.){vec3 n=N(p),l=normalize(vec3(-.48,.68,.72)),v=normalize(ro-p),h=normalize(l+v),base=M(p,id);float dif=max(dot(n,l),0.),sp=pow(max(dot(n,h),0.),id<3.5?48.:88.),rim=pow(1.-max(dot(n,v),0.),2.);col=base*(.22+dif*.92)+vec3(.8,.88,1.)*sp*.58+tint*rim*.34;if(kind==1&&id>1.5&&id<2.5)col+=vec3(1.,.25,.025)*sin(clamp(attack,0.,1.)*3.14159)*.42;col=mix(BG(uv),col,exp(-t*.08));}col*=1.-smoothstep(.35,1.1,length(uv))*.42;col+=(H(gl_FragCoord.xy)-.5)/255.;col=pow(max(col,0.),vec3(.92));gl_FragColor=vec4(col,1.);}
\`;
function rgb(v){let h=String(v||'#9858dc').replace('#','');return [0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255||0);}
function create(type){let canvas,gl,program,U={},cfg={},time=0,mouse={x:0,y:0},left=0;const kind=type==='spider'?0:type==='scorpion'?1:2;
function compile(t,s){let x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw new Error('Premium shader: '+gl.getShaderInfoLog(x));return x;}
return{initialize(ctx){canvas=ctx.canvas;gl=canvas.getContext('webgl',{alpha:false,antialias:true,powerPreference:'low-power'});if(!gl)throw new Error('WebGL недоступен.');program=gl.createProgram();gl.attachShader(program,compile(gl.VERTEX_SHADER,VS));gl.attachShader(program,compile(gl.FRAGMENT_SHADER,FS));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program));gl.useProgram(program);let b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);let a=gl.getAttribLocation(program,'p');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);for(let n of ['res','mouse','time','attack','size','tint','kind'])U[n]=gl.getUniformLocation(program,n);gl.uniform1i(U.kind,kind);},applySettings(s){cfg=s||{};},onMouseMove(x,y){mouse={x,y};},onMouseClick(){if(kind===1)left=.72;},update(dt){time+=Math.min(dt,.05);left=Math.max(0,left-dt);},render(){if(!gl)return;if(canvas.height>1200){let q=1200/canvas.height;canvas.width=Math.round(canvas.width*q);canvas.height=1200;}gl.viewport(0,0,canvas.width,canvas.height);gl.useProgram(program);gl.uniform2f(U.res,canvas.width,canvas.height);gl.uniform2f(U.mouse,mouse.x,mouse.y);gl.uniform1f(U.time,time);gl.uniform1f(U.attack,left>0?1.-left/.72:0.);gl.uniform1f(U.size,Number(cfg.size)||1.);gl.uniform3fv(U.tint,rgb(cfg.glow||(kind===2?'#e7b84d':kind===1?'#e58a31':'#9a55dc')));gl.drawArrays(gl.TRIANGLES,0,3);},dispose(){if(gl){gl.getExtension('WEBGL_lose_context')?.loseContext();gl=null;}canvas=null;}};
}
return{create};
})();