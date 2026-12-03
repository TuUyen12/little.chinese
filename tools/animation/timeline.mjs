import { clamp, lerp, smooth } from './draw2d.mjs';
import { character, shadow } from './rig.mjs';
import { createScene, ground } from './scenes.mjs';
import { mouthAt } from './speech.mjs';

const neutral={open:0,width:.5,teeth:0};
const expressions={
  happy:{smile:.95,brow:.35},
  curious:{smile:.55,brow:.9},
  confused:{smile:.35,brow:.7},
  surprised:{smile:.66,brow:1},
  sad:{smile:.08,brow:.4},
};

function gesture(kind,t) {
  switch(kind) {
    case 'wave': return [90+Math.sin(t*14)*17,-181+Math.cos(t*14)*8];
    case 'ask': return [107+Math.sin(t*5)*6,-126+Math.cos(t*6)*7];
    case 'introduce': return [22,-108+Math.sin(t*7)*5];
    case 'point': return [134,-105+Math.sin(t*3)*4];
    default: return [67,-83];
  }
}

function pulse(t, from, to, fade=.2) {
  return smooth((t-from)/fade)*smooth((to-t)/fade);
}

function poseAt(staging,index,cast,speech,t) {
  const {actor,entry,stand,seat,arrival,gait}=staging;
  const facing=entry<stand?1:-1;
  const last=speech.turns.at(-1);
  const followStart=last.end+.26+index*.14;
  const arrivalSeat=followStart+.95;
  const incoming=smooth(t/arrival);
  const bench=smooth((t-followStart)/.95);
  const sit=smooth((t-arrivalSeat)/.55);
  const running=gait==='run' && t<arrival;
  const positionAt=time=>lerp(lerp(entry,stand,smooth(time/arrival)),seat,smooth((time-followStart)/.95));
  const x=positionAt(t);
  const moving=clamp(Math.abs(positionAt(t+.026)-positionAt(t-.026))/7.8);
  const stridePhase=(Math.abs(x-entry)/(running?63:76))*Math.PI*2.0+index*.9;
  const stride={
    swing:Math.sin(stridePhase)*moving*(running?32:26),
    backLift:Math.max(0,Math.cos(stridePhase))*moving*(running?25:16),
    frontLift:Math.max(0,-Math.cos(stridePhase))*moving*(running?25:16),
    bob:Math.abs(Math.sin(stridePhase))*(running?9:5)*moving+Math.sin(t*2.7+index*2.1)*1.35,
  };
  const active=speech.turns.find(turn=>t>=turn.start && t<turn.end);
  const speaking=active?.actor===actor;
  const response=speaking?pulse(t,active.start-.065,active.end+.1):0;
  const suggestSeat=index===0?pulse(t,last.end-.01,followStart+.49,.17):0;
  const hand=suggestSeat?'point':speaking?active.gesture:'idle';
  const [gx,gy]=gesture(hand,t);
  const gesturing=Math.max(response,suggestSeat);
  const swing=Math.sin(stridePhase)*moving*(running?21:14);
  const expression=expressions[speaking?active.expression:'happy'];
  const blink=Math.max(0,1-Math.abs((t+.89+index*.76)%3.13-.17)/.12);
  const meet=pulse(t,arrival-.24,arrival+.41,.31);
  const turn=pulse(t,arrival-.31,arrival+.32,.23)+pulse(t,arrivalSeat-.27,arrivalSeat+.3,.2)*.72;
  return {
    kind:actor, x, y:ground-sit*14, facing, turn, sit, stride, scale:cast[actor].scale,
    blink, brow:expression.brow+meet*.25, smile:expression.smile,
    profile:lerp(.76,.24,sit)+meet*.14,
    gaze:lerp(6.2,3.4,sit)+Math.sin(t*1.35+index)*1.1,
    nod:(speaking?Math.sin(t*4.1)*response*.42:Math.sin(t*3.1)*.24)+meet*.28,
    tilt:Math.sin(t*2.0+index*2)*.035+moving*(running?.1:.046)+meet*.092-sit*.045,
    ears:Math.sin(t*3.4+index)*.026+Math.sin(stridePhase)*moving*.14,
    mouth:speaking?mouthAt(active,t):neutral,
    pose:gesturing>.34?hand:'rest',
    near:[lerp(66+swing,gx,gesturing),lerp(-83-sit*8,gy,gesturing)],
    far:[-64-swing*.64,-93+Math.cos(stridePhase)*moving*9+incoming*3-bench*2],
  };
}

export function createAnimation(episode,cast,speech,createCanvas) {
  const scene=createScene(episode.scene,createCanvas);
  return (ctx,t)=>{
    scene(ctx,t);
    const states=episode.staging.map((role,index)=>poseAt(role,index,cast,speech,t));
    for(const state of states) shadow(ctx,state);
    for(const state of states) character(ctx,state);
  };
}
