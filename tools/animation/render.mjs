import assert from 'node:assert/strict';
import { spawn, spawnSync, execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { createCanvas } from '@napi-rs/canvas';
import { width, height } from './scenes.mjs';
import { buildSpeech } from './speech.mjs';
import { createAnimation } from './timeline.mjs';

const fps = 24;
const { values: options } = parseArgs({
  options: {
    episode: { type:'string' },
    model: { type:'string' },
    out: { type:'string' },
    ffmpeg: { type:'string', default:'ffmpeg' },
    rhubarb: { type:'string', default:'rhubarb' },
    source: { type:'string' },
    preview: { type:'boolean', default:false },
  },
});
assert(options.episode && options.model && options.out,'Use --episode, --model and --out.');
const episode=JSON.parse(readFileSync(resolve(options.episode),'utf8'));
const cast=JSON.parse(readFileSync(new URL('./cast.json',import.meta.url),'utf8'));
assert(/^[a-z0-9-]+$/.test(episode.id),'Invalid episode ID');
assert(episode.staging.length===2 && episode.turns.length>0,'Provide two stage positions and dialogue');
assert(new Set(episode.staging.map(role=>role.actor)).size===2,'Use two distinct performers');
assert(episode.turns.every(turn=>episode.staging.some(role=>role.actor===turn.actor) &&
  cast[turn.actor] && turn.han && turn.pinyin && turn.vi),'Every turn needs a cast member and three subtitle lines');
const staged=resolve(options.out);
mkdirSync(staged,{recursive:true});

function probeSource(file) {
  const probe=spawnSync(options.ffmpeg,['-hide_banner','-i',file,'-t','0','-f','null','-'],{encoding:'utf8',windowsHide:true});
  if(probe.status!==0) throw new Error('Failed to read reference video: '+probe.stderr);
  const match=probe.stderr.match(/Duration: (\d+):(\d+):(\d+(?:\.\d+)?)/);
  assert(match && probe.stderr.includes('Video:'),'Invalid reference video');
  return {duration:Number(match[1])*3600+Number(match[2])*60+Number(match[3]), audio:probe.stderr.includes('Audio:')};
}

const reference=options.source?probeSource(options.source):null;
if(reference) {
  const starts=episode.referenceTiming?.voiceStarts;
  assert(starts?.length===episode.turns.length &&
    starts.every((value,i)=>Number.isFinite(value)&&value>=.08&&value<reference.duration-.25&&(i===0||value-starts[i-1]>.25)),
  'Reference clip needs one ordered voice start for each line');
}
const speech=buildSpeech(episode,cast,{...options,sourceDuration:reference?.duration},staged);
const lesson={
  id:episode.id, level:episode.level, title:episode.title, description:episode.description,
  duration:speech.duration, practice:episode.practice,
  ...(reference && {videoSource:episode.referenceTiming.source}),
  speakers:speech.turns.map(turn=>cast[turn.actor].label),
  captions:speech.turns.map(turn=>[turn.start, turn.end, turn.han, turn.pinyin, turn.vi]),
};
writeFileSync(join(staged,'lesson.json'),JSON.stringify(lesson,null,2)+'\n');
writeFileSync(join(staged,'timings.json'),JSON.stringify(speech.turns,null,2)+'\n');

function useReference() {
  execFileSync(options.ffmpeg,[
    '-v','error','-y','-i',options.source,'-vf','fps=2,scale=320:-1,tile=4x5',
    '-frames:v','1',join(staged,'storyboard.jpg'),
  ],{windowsHide:true});
  if(options.preview) return;
  const audio=reference.audio
    ? ['-filter_complex','[0:a]volume=0.17[bg];[1:a]aformat=channel_layouts=stereo[voice];[voice][bg]amix=inputs=2:duration=first:dropout_transition=0,volume=2,loudnorm=I=-18:TP=-1.5:LRA=7[a]','-map','[a]']
    : ['-map','1:a:0','-af','loudnorm=I=-18:TP=-1.5:LRA=7'];
  execFileSync(options.ffmpeg,[
    '-v','error','-y','-i',options.source,'-i',speech.audio,'-map','0:v:0',...audio,
    '-c:v','copy','-c:a','aac','-ar','44100','-b:a','128k','-movflags','+faststart',
    join(staged,episode.id+'.mp4'),
  ],{windowsHide:true});
  execFileSync(options.ffmpeg,[
    '-v','error','-y','-ss',String(episode.referenceTiming.coverAt),'-i',options.source,
    '-frames:v','1','-c:v','libwebp','-quality','89',join(staged,episode.id+'.webp'),
  ],{windowsHide:true});
}

if(reference) {
  useReference();
  console.log(episode.id,speech.duration+'s',speech.turns.length+' dubbed lines',staged);
  process.exit(0);
}
const canvas=createCanvas(width,height);
const ctx=canvas.getContext('2d',{alpha:false});
const draw=createAnimation(episode,cast,speech,createCanvas);

function inspectFrames() {
  const inspect=[0,episode.opening*.47,...speech.turns.map(turn=>(turn.voiceStart+turn.voiceEnd)/2),
    speech.duration-episode.closing*.75,speech.duration-.2];
  const cellWidth=320;
  const cellHeight=202;
  const board=createCanvas(cellWidth*3,cellHeight*Math.ceil(inspect.length/3));
  const boardCtx=board.getContext('2d');
  boardCtx.fillStyle='#fff7ec';
  boardCtx.fillRect(0,0,board.width,board.height);
  boardCtx.font='13px sans-serif';
  for(const [i,time] of inspect.entries()){
    const frame=Math.round(time*fps)/fps;
    draw(ctx,frame);
    const x=(i%3)*cellWidth,y=Math.floor(i/3)*cellHeight;
    boardCtx.drawImage(canvas,x,y,320,180);
    boardCtx.fillStyle='#533d4b';
    boardCtx.fillText(frame.toFixed(2)+' s',x+9,y+195);
  }
  writeFileSync(join(staged,'storyboard.jpg'),board.toBuffer('image/jpeg',94));
}

async function encode() {
  const target=join(staged,episode.id+'.mp4');
  const args=[
    '-hide_banner','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgba',
    '-s:v',width+'x'+height,'-r',String(fps),'-i','pipe:0','-i',speech.audio,
    '-map','0:v:0','-map','1:a:0','-c:v','libx264','-preset','veryfast','-crf','21',
    '-vf','setsar=1','-profile:v','main','-pix_fmt','yuv420p','-g',String(fps*2),
    '-af','loudnorm=I=-18:TP=-1.5:LRA=7','-c:a','aac','-ar','44100','-b:a','112k','-movflags','+faststart',target,
  ];
  const encoder=spawn(options.ffmpeg,args,{stdio:['pipe','ignore','pipe'],windowsHide:true});
  let detail='';
  encoder.stderr.on('data',chunk=>{detail+=chunk.toString();});
  const ended=new Promise(resolve=>{
    encoder.on('close',resolve);
    encoder.on('error',error=>{ detail+=error.message; resolve(1); });
  });
  let interrupted=false;
  encoder.stdin.on('error',()=>{interrupted=true;});
  const total=Math.ceil(speech.duration*fps);
  for(let i=0;i<total&&!interrupted;i++){
    draw(ctx,i/fps);
    await new Promise(resolve=>encoder.stdin.write(canvas.data(),error=>{if(error) interrupted=true;resolve();}));
  }
  encoder.stdin.end();
  if(await ended || interrupted) throw new Error('FFmpeg encode failed: '+detail);
  draw(ctx,episode.opening+.22);
  const png=join(staged,'cover.png');
  writeFileSync(png,canvas.toBuffer('image/png'));
  execFileSync(options.ffmpeg,['-v','error','-y','-i',png,'-c:v','libwebp','-quality','89',join(staged,episode.id+'.webp')],{windowsHide:true});
}

inspectFrames();
if (!options.preview) await encode();
console.log(episode.id, speech.duration+'s', speech.turns.length+' lines', staged);
