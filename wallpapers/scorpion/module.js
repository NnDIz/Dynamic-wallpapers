registerWallpaper(() => {
 let c,x,cfg={},t=0,mouse={x:0,y:0},p={x:0,y:0},strike=0,crack=0,hit={x:0,y:0};
 const seg=(a,b,w,col)=>{x.beginPath();x.moveTo(a.x,a.y);x.quadraticCurveTo((a.x+b.x)/2+w,(a.y+b.y)/2,a.x+(b.x-a.x)*.78,b.y+(a.y-b.y)*.78);x.lineTo(b.x,b.y);x.lineWidth=w*1.5;x.lineCap='round';x.strokeStyle=col;x.stroke();};
 return {initialize({canvas}){c=canvas;x=c.getContext('2d');},applySettings(s){cfg=s||{};},onMouseMove(a,b){mouse={x:a,y:b};},onMouseClick(a,b){strike=1;crack=1.5;hit={x:a,y:b};},
 update(dt){t+=dt;const k=1-Math.exp(-dt*(cfg.follow||2.8));p.x+=(mouse.x*.42-p.x)*k;p.y+=(mouse.y*.42-p.y)*k;strike=Math.max(0,strike-dt*2.4);crack=Math.max(0,crack-dt);},
 render(){const h=c.height,w=c.width;x.setTransform(h,0,0,-h,w/2,h/2);x.fillStyle='#090907';x.fillRect(-w/h/2,-.5,w/h,1);const g=x.createRadialGradient(p.x,p.y,0,p.x,p.y,.5);g.addColorStop(0,'#a85d1b33');g.addColorStop(1,'#09090700');x.fillStyle=g;x.fillRect(-w/h/2,-.5,w/h,1);
 x.save();x.translate(p.x,p.y);x.rotate(Math.sin(t)*.04);const tail=[{x:-.01,y:.03},{x:-.07,y:.09},{x:-.10,y:.17},{x:-.07,y:.24},{x:-.01-strike*.15,y:.29+strike*.07}];for(let i=0;i<4;i++){seg(tail[i],tail[i+1],.014,'#a95d26');x.beginPath();x.arc(tail[i].x,tail[i].y,.012,0,7);x.fillStyle='#e4a34e';x.fill();}
 x.beginPath();x.moveTo(tail[4].x-.02,tail[4].y);x.quadraticCurveTo(tail[4].x+.02,tail[4].y+.05,tail[4].x+.04,tail[4].y+.02);x.quadraticCurveTo(tail[4].x+.01,tail[4].y-.02,tail[4].x-.02,tail[4].y);x.fillStyle='#f2bd61';x.fill();
 for(let side of [-1,1])for(let i=0;i<3;i++)seg({x:side*.025,y:-.01-i*.018},{x:side*(.09+i*.012),y:-.05-i*.045},.009,'#b87937');
 x.beginPath();x.ellipse(0,0,.09,.055,0,0,7);x.fillStyle='#63351d';x.fill();x.lineWidth=.009;x.strokeStyle='#e0a04c';x.stroke();x.beginPath();x.ellipse(.01,.005,.056,.033,0,0,7);x.fillStyle='#a65d28';x.fill();for(let i=-2;i<=2;i++){x.beginPath();x.arc(i*.022,.012,.006,0,7);x.fillStyle='#ffdb8a';x.fill();}x.restore();
 if(crack>0){x.save();x.translate(hit.x,hit.y);x.globalAlpha=Math.min(1,crack*1.5);x.strokeStyle='#f6d8a1';x.lineWidth=.0025;for(let i=0;i<9;i++){const a=i*Math.PI*2/9;x.beginPath();x.moveTo(0,0);for(let j=1;j<=4;j++){const r=.045*j;x.lineTo(Math.cos(a+(j%2?1:-1)*.08)*r,Math.sin(a+(j%2?1:-1)*.08)*r);}x.stroke();}x.restore();}x.setTransform(1,0,0,1,0,0);},dispose(){x=null;}
 };
});