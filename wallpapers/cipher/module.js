registerWallpaper(() => {
 let c,x,cfg={},t=0,mouse={x:0,y:0},pulse=0;
 const tri=()=>{x.beginPath();x.moveTo(0,.32);x.lineTo(-.235,-.23);x.lineTo(.235,-.23);x.closePath();};
 return {initialize({canvas}){c=canvas;x=c.getContext('2d');},applySettings(s){cfg=s||{};},onMouseMove(a,b){mouse={x:a,y:b};},onMouseClick(){pulse=1;},update(dt){t+=dt;pulse=Math.max(0,pulse-dt*1.7);},
 render(){const h=c.height,w=c.width;x.setTransform(h,0,0,-h,w/2,h/2);x.fillStyle='#08070f';x.fillRect(-w/h/2,-.5,w/h,1);for(let i=0;i<75;i++){x.globalAlpha=.12+.22*(.5+.5*Math.sin(t+i));x.fillStyle='#d9c5ff';x.fillRect(((i*73)%997)/997*w/h-w/h/2,((i*137)%991)/991-.5,.0025,.0025);}x.globalAlpha=1;
 const glow=cfg.glow||'#f0bd42';x.save();x.translate(0,Math.sin(t*1.15)*.025);x.rotate(Math.sin(t*.35)*.045);x.shadowColor=glow;x.shadowBlur=28+25*pulse;tri();x.fillStyle='#e6b83e';x.fill();x.lineWidth=.009;x.strokeStyle='#fff0a0';x.stroke();x.shadowBlur=0;
 x.beginPath();x.ellipse(0,.015,.092,.057,0,0,7);x.fillStyle='#fff4d2';x.fill();x.strokeStyle='#6c4215';x.lineWidth=.007;x.stroke();const ex=Math.max(-.035,Math.min(.035,mouse.x*.12)),ey=Math.max(-.018,Math.min(.018,mouse.y*.12));x.beginPath();x.ellipse(ex,ey,.023,.039,0,0,7);x.fillStyle='#6d3217';x.fill();x.beginPath();x.arc(ex,ey,.011,0,7);x.fillStyle='#130d17';x.fill();x.beginPath();x.arc(ex-.006,ey+.012,.004,0,7);x.fillStyle='#fff';x.fill();
 x.strokeStyle=glow;x.lineWidth=.0025;x.beginPath();x.ellipse(0,0,.34,.39,t*.3,0,7);x.stroke();for(let i=0;i<3;i++){const a=t*(.35+i*.08)+i*2.094;x.save();x.rotate(a);x.fillStyle='#ffe18a';x.fillRect(.328,-.012,.024,.024);x.restore();}x.restore();x.setTransform(1,0,0,1,0,0);},dispose(){x=null;}
 };
});