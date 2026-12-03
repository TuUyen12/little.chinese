import { box, curve, fade, line, oval, paint, polygon, sparkle } from './draw2d.mjs';

export const width = 960;
export const height = 540;
export const ground = 448;

function cloud(ctx, x, y, s) {
  const color='#fff9e39a';
  oval(ctx,x-26*s,y+7*s,31*s,15*s,color);
  oval(ctx,x,y,32*s,24*s,color);
  oval(ctx,x+31*s,y+8*s,30*s,14*s,color);
}

function plumTree(ctx,x,y,scale,direction) {
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(direction*scale,scale);
  curve(ctx,[0,0],[-32,-156],[17,-251],'#9e7774',27);
  curve(ctx,[0,-84],[30,-144],[76,-180],'#9e7774',16);
  curve(ctx,[-6,-132],[-50,-167],[-89,-175],'#a9807b',14);
  for(const [cx,cy,rx,ry,color] of [[-69,-205,70,50,'#e6a2a6'],[42,-239,101,56,'#e8a4a9'],[-4,-258,88,62,'#f0b6b4'],[91,-195,74,47,'#efb3b9'],[-40,-239,68,36,'#f7c9c0']]) {
    oval(ctx,cx,cy,rx,ry,color);
  }
  for(let i=0;i<38;i++) {
    const px=-113+(i*29)%264, py=-271+(i*13)%111;
    oval(ctx,px,py,3+(i%4),2+(i%3),i%3?'#ffdfcb9b':'#ffd4dc');
  }
  ctx.restore();
}

function pavilion(ctx,x,y) {
  ctx.save();
  ctx.translate(x,y);
  const wall='#a27272';
  box(ctx,-99,142,198,10,5,'#b79387');
  box(ctx,-85,133,170,13,5,'#d9aa96');
  for(const dx of [-75,-24,24,75]) box(ctx,dx-5,67,10,67,4,wall);
  for(const dx of [-75,24]) {
    box(ctx,dx,104,51,7,2,wall);
    box(ctx,dx+4,111,43,3,1,'#c2978b');
  }
  ctx.beginPath();
  ctx.moveTo(-124,71); ctx.quadraticCurveTo(-69,61,-34,28);
  ctx.quadraticCurveTo(0,10,34,28);ctx.quadraticCurveTo(69,61,124,71);
  ctx.quadraticCurveTo(98,85,0,77);ctx.quadraticCurveTo(-98,85,-124,71);ctx.closePath();
  paint(ctx,'#4c8587','#3a6e73',3);
  curve(ctx,[-124,71],[0,89],[124,71],'#31676e',5);
  for(const offset of [-28,-13,0,13,28]) {
    curve(ctx,[offset*.73,33],[offset*1.6,65],[offset*2.8,77],'#6e9e99',2.2);
  }
  for (const dx of [-67,67]) {
    line(ctx,[[dx,78],[dx,94]],'#9d7064',2);
    oval(ctx,dx,101,8,10,'#eb977a','#bd756c',-.1,1);
    line(ctx,[[dx,112],[dx,117]],'#d3886b',1.4);
  }
  ctx.restore();
}

function bench(ctx,tint='#93665a') {
  box(ctx,350,352,260,63,13,'#b27f67',tint,3);
  box(ctx,359,359,241,16,6,'#dfa77e');
  box(ctx,359,380,241,18,6,'#cf9470');
  for (const x of [367,590]) box(ctx,x,394,16,55,4,'#946f65');
  box(ctx,342,405,276,18,8,'#efbc8e',tint,2.7);
  box(ctx,343,419,274,8,4,'#bb866c');
}

function park(ctx) {
  box(ctx,0,0,width,height,0,fade(ctx,'#aacfd0','#fff1cc',0,340));
  oval(ctx,743,91,42,42,'#ffe7a95e');
  cloud(ctx,247,70,1.15);cloud(ctx,648,140,.74);cloud(ctx,860,115,.72);
  polygon(ctx,[[0,295],[140,224],[281,252],[458,195],[661,265],[804,213],[960,235],[960,383],[0,383]],'#a7c7a7');
  polygon(ctx,[[0,311],[160,277],[359,303],[558,257],[734,285],[960,254],[960,449],[0,449]],'#b9cf99');
  ctx.beginPath();
  ctx.moveTo(0,356);ctx.quadraticCurveTo(332,316,593,347);
  ctx.quadraticCurveTo(815,365,960,310);ctx.lineTo(960,540);ctx.lineTo(0,540);ctx.closePath();
  paint(ctx,fade(ctx,'#9fbd90','#89ac89',326,540));
  pavilion(ctx,492,157);
  ctx.beginPath();
  ctx.moveTo(75,540);ctx.bezierCurveTo(113,450,252,366,475,331);
  ctx.bezierCurveTo(563,323,568,342,488,360);ctx.bezierCurveTo(723,362,900,418,943,540);ctx.closePath();
  paint(ctx,fade(ctx,'#f8dbb1','#f3d2a7',328,540));
  oval(ctx,481,440,225,55,'#f9dfb150');
  for(const [x,y,rx] of [[215,479,20],[737,465,18],[157,517,21],[665,501,28],[496,531,20],[330,468,14]]) {
    oval(ctx,x,y,rx,3,'#ccaa8e6f');
    oval(ctx,x+1,y-2,rx*.7,2,'#fff4cd7a');
  }
  plumTree(ctx,71,396,1.23,1);
  plumTree(ctx,887,366,.89,-1);
  for(let i=0;i<63;i++) {
    const x=(21+i*127)%960,y=367+(i*67)%168;
    if(x>200 && x<758 && y>395) continue;
    oval(ctx,x,y,3+i%4,2,i%3===0?'#ffd9c2':'#d9acaa',undefined,i*.35);
  }
  bench(ctx);
  for(let i=0;i<4100;i++) {
    ctx.fillStyle=i%2?'#fff8ea24':'#78556212';
    ctx.fillRect((i*223.517)%width,(i*173.683)%height,.5+(i%3)*.28,.67);
  }
}

export function createScene(name, makeCanvas) {
  if (name !== 'park') throw new Error('Unknown animation setting ' + name);
  const canvas=makeCanvas(width,height);
  park(canvas.getContext('2d'));
  return (ctx,t)=>{
    ctx.drawImage(canvas,0,0);
    for(let i=0;i<12;i++){
      const x=(66+i*211+t*(11+i%4*4))%width;
      const y=112+(i*91+t*(18+i%3*5))%302;
      oval(ctx,x,y,3.7,2,'#f6c3b7ae',undefined,t*1.6+i);
    }
    sparkle(ctx,278,175,3+Math.sin(t*2.2),'#fff0d4');
  };
}
