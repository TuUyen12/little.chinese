import { ink, lerp, oval, box, polygon, line, curve, fade, sparkle } from './draw2d.mjs';

function foot(ctx, base, lift, sit, color, paws, isNear) {
  const x=base+lift.x+sit*16, y=-12-lift.y;
  const knee=[base+lift.x*.46+sit*24,-31-lift.y*.35+sit*7];
  const hip=[base,-64+sit*35];
  curve(ctx,hip,knee,[x,y-4],ink,isNear?33:29);
  curve(ctx,hip,knee,[x,y-4],color,isNear?29:25);
  oval(ctx,x+4,y,22,13,paws,ink,-lift.x*.004,2.3);
  if (isNear) curve(ctx,[x+10,y+2],[x+12,y-3],[x+13,y-5],'#ffffff66',1.7);
}

function foreleg(ctx, start, end, coat, fur, pose) {
  const elbow=[start[0]+(end[0]-start[0])*.48+4,
    lerp(start[1],end[1],.48)+Math.max(5,18-Math.abs(end[0]-start[0])*.1)];
  curve(ctx,start,elbow,end,ink,26);
  curve(ctx,start,elbow,end,coat,22);
  oval(ctx,end[0]+4,end[1],16,13,fur,ink,.12,2.15);
  if (pose==='point') {
    curve(ctx,[end[0]+10,end[1]-2],[end[0]+20,end[1]-8],[end[0]+25,end[1]-5],ink,7);
    curve(ctx,[end[0]+10,end[1]-2],[end[0]+20,end[1]-8],[end[0]+25,end[1]-5],fur,4.8);
  } else {
    line(ctx,[[end[0]+9,end[1]+3],[end[0]+10,end[1]-2]],'#b7878a66',1.6);
  }
}

function drawMouth(ctx, x, y, mouth, smile) {
  if (mouth.open < .1) {
    curve(ctx,[x-13,y-2],[x,y+lerp(-9,14,smile)],[x+15,y-3],'#5d3d4c',2.7);
    return;
  }
  const rx=lerp(7,19,mouth.width);
  const ry=1.6+mouth.open*14;
  oval(ctx,x,y+3,rx,ry,'#5c3548','#5b3a4c',0,1.4);
  ctx.save();
  ctx.beginPath(); ctx.ellipse(x,y+3,rx,ry,0,0,Math.PI*2); ctx.clip();
  oval(ctx,x+2,y+6+ry*.7,rx*.7,Math.max(2,ry*.36),'#ec9b9d');
  if(mouth.teeth>.22) box(ctx,x-rx*.72,y+.5-ry,rx*1.44,Math.max(1.8,ry*mouth.teeth*.42),2,'#fff5e8');
  ctx.restore();
}

const furPalette={
  panda:{coat:'#514859',shade:'#393446',fur:'#f2eadb',lower:'#ecd9c4',paws:'#514456',face:'#fff4de',blush:'#edaf99'},
  rabbit:{coat:'#92ad90',shade:'#779586',fur:'#efd3bd',lower:'#dbb197',paws:'#e3b6a3',face:'#ffe8cd',blush:'#f0a58f'},
};

function face(ctx, state, color) {
  const panda=state.kind==='panda';
  const headAngle=state.tilt;
  ctx.save();
  ctx.translate(3+state.nod*2,-177+state.nod*4);
  ctx.rotate(headAngle);
  if (!panda) {
    ctx.save();ctx.translate(-37,-41);ctx.rotate(-.22+state.ears);
    oval(ctx,0,-47,20,59,color.fur,ink,-.09,2.6);
    oval(ctx,0,-49,10,44,'#dfa599','',-.09);
    ctx.restore();
    ctx.save();ctx.translate(32,-46);ctx.rotate(.20-state.ears*.6);
    oval(ctx,0,-47,19,60,color.fur,ink,.08,2.6);
    oval(ctx,0,-47,10,43,'#eab4a4','',.08);
    ctx.restore();
  } else {
    oval(ctx,-52,-51,27,27,fade(ctx,'#64546a','#44394e',-77,-35),ink,-.45,2.7);
    oval(ctx,56,-49,26,26,fade(ctx,'#665368','#41384a',-73,-27),ink,.48,2.7);
    oval(ctx,-52,-54,16,14,'#8c6d7e','',.25);
    oval(ctx,56,-49,16,14,'#806478','',-.18);
  }
  oval(ctx,0,0,panda?80:72,panda?66:64,fade(ctx,color.face,color.lower,-70,69),ink,.03,3);
  oval(ctx,6,19,panda?66:59,45,color.face);
  ctx.translate(state.profile*7,0);
  ctx.scale(1-state.profile*.08,1);
  if (panda) {
    oval(ctx,-29,-6,24,28,'#5a4b60',undefined,.39);
    oval(ctx,43,-6,23,29,'#56495c',undefined,-.45);
  }
  oval(ctx,-53,24,13,7,color.blush+'bb',undefined,-.2);
  oval(ctx,54,25,13,7,color.blush+'bb',undefined,.22);
  for (const [i,x] of [-26,38].entries()) {
    const y=-6+i*.7;
    if (state.blink>.75) {
      curve(ctx,[x-9,y],[x,y+6],[x+9,y],panda?'#f3ddce':ink,2.5);
    } else {
      oval(ctx,x,y,11,Math.max(2.7,13*(1-state.blink)),panda?'#fff5ea':'#fff8ee');
      oval(ctx,x+state.gaze,y+.7,6.65,Math.max(2,9.3*(1-state.blink)),'#463846');
      oval(ctx,x+state.gaze-2,y-3,2.5,Math.max(1.1,3.15*(1-state.blink)),'#fff7e5');
    }
    if (!panda || state.brow>.35) curve(ctx,[x-10,y-19-state.brow*4],[x,y-26-state.brow*7],[x+10,y-19-state.brow*4],panda?'#564659':'#935f69',2.8);
  }
  oval(ctx,8,18,panda?9:6.2,panda?5.8:4.5,panda?'#594155':'#a85e64',undefined,-.1);
  line(ctx,[[8,22],[8,27]],'#815362',1.8);
  drawMouth(ctx,8,29,state.mouth,state.smile);
  ctx.restore();
}

function shadow(ctx,state) {
  const y=state.y;
  oval(ctx,state.x+6,y+6,70*state.scale,14*state.scale,'#53384b1f');
  oval(ctx,state.x+3,y+4,52*state.scale,8*state.scale,'#54384b19');
}

function character(ctx,state) {
  const color=furPalette[state.kind];
  const panda=state.kind==='panda';
  ctx.save();
  ctx.translate(state.x,state.y);
  ctx.scale(state.facing*state.scale*(1-.15*state.turn),state.scale);
  const stride=state.stride;
  foot(ctx,-26,{x:stride.swing,y:stride.backLift},state.sit,color.shade,color.paws,false);
  foot(ctx,26,{x:-stride.swing,y:stride.frontLift},state.sit,color.coat,color.paws,true);
  ctx.translate(0,state.sit*33-stride.bob);
  if (state.kind==='rabbit') oval(ctx,-62,-69,23,23,'#f3ddc4',ink,-.35,2.4);
  foreleg(ctx,[-39,-117],state.far,color.shade,panda?color.paws:color.fur,'rest');
  oval(ctx,0,-90-state.sit*6,panda?63:55,57-state.sit*13,fade(ctx,color.coat,color.shade,-147,-31),ink,.02,2.8);
  if (panda) {
    oval(ctx,1,-82-state.sit*5,42,38-state.sit*8,'#f4e3cc');
  } else {
    line(ctx,[[7,-126],[5,-49]],'#4e776b9e',2.4);
    box(ctx,-32,-81,25,18,5,'#ffffff24','#5474656c',1.5);
    for(const y of [-104,-87,-67]) oval(ctx,9,y,2.7,2.7,'#f5ce94');
  }
  face(ctx,state,color);
  if (panda) {
    curve(ctx,[-50,-133],[0,-110],[51,-135],'#af6655',19);
    curve(ctx,[-49,-137],[0,-118],[51,-138],'#e68c62',16);
    polygon(ctx,[[31,-126],[57,-130],[73,-105],[60,-85],[39,-96]],'#e88964','#a15c56',2.2);
    line(ctx,[[51,-96],[57,-91]],'#f5b77f',2);
  } else {
    polygon(ctx,[[-31,-123],[-11,-107],[9,-123],[-6,-132]],'#d1deaa','#628775',1.7);
    polygon(ctx,[[9,-123],[26,-107],[37,-120],[28,-131]],'#d1deaa','#628775',1.7);
    sparkle(ctx,-20,-92,6,'#f6d985');
  }
  foreleg(ctx,[44,-114],state.near,color.coat,panda?color.paws:color.fur,state.pose);
  ctx.restore();
}

export { character, shadow };
