registerWallpaper(() => {
 let c,x,cfg={},t=0,mouse={x:0,y:0},p={x:0,y:0};
 const line=(a,b,w,col)=>{x.beginPath();x.moveTo(a.x,a.y);x.lineTo(b.x,b.y);x.lineWidth=w;x.strokeStyle=col;x.lineCap='round';x.stroke();};
 return {
 initialize({canvas}){c=canvas;x=c.getContext('2d');},applySettings(s){cfg=s||{};},onMouseMove(a,b){mouse={x:a,y:b};},
 update(dt){t+=dt;const k=1-Math.exp(-dt*(cfg.speed||5));p.x+=(mouse.x-p.x)*k;p.y+=(mouse.y-p.y)*k;},
 render(){const h=c.height,w=c.width;x.setTransform(h,0,0,-h,w/2,h/2);x.fillStyle='#070812';x.fillRect(-w/h/2,-.5,w/h,1);
 const g=x.createRadialGradient(p.x,p.y,0,p.x,p.y,.48);g.addColorStop(0,(cfg.glow||'#8739d7')+'44');g.addColorStop(1,'#07081200');x.fillStyle=g;x.fillRect(-w/h/2,-.5,w/h,1);
 x.save();x.translate(p.x,p.y);for(let side of [-1,1])for(let i=0;i<4;i++){const y=(i-1.5)*.045,phase=t*8+i*1.6+(side<0?Math.PI:0),knee={x:side*(.10+i*.008),y:y+.035},foot={x:side*(.17+i*.01)+Math.sin(phase)*.025,y:y+.025+Math.cos(phase)*.025};line({x:side*.025,y},knee,.009,'#24152e');line(knee,foot,.006,'#bd80e9');x.beginPath();x.arc(foot.x,foot.y,.006,0,7);x.fillStyle='#ead0ff';x.fill();}
 x.shadowColor=cfg.glow||'#8739d7';x.shadowBlur=22;x.beginPath();x.ellipse(-.005,0,.052,.066,0,0,7);x.fillStyle='#17121e';x.fill();x.lineWidth=.006;x.strokeStyle='#b76be5';x.stroke();x.beginPath();x.ellipse(.045,.002,.033,.026,0,0,7);x.fillStyle='#25142d';x.fill();x.stroke();x.shadowBlur=0;x.fillStyle='#f0d7ff';x.beginPath();x.arc(.055,.014,.006,0,7);x.fill();x.restore();x.setTransform(1,0,0,1,0,0);},
 dispose(){x=null;}
 };
});