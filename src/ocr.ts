import {readFile} from 'node:fs/promises';
import {availableParallelism} from 'node:os';
import {join} from 'node:path';
import type {InferenceSession} from 'onnxruntime-node';

type Box=[number,number,number,number]; // Left, top, right and bottom (exclusive).
type Line={text:string;score:number;box:Box};
type Bitmap={width:number;height:number;bgra:Buffer};
export type OcrResult={text:string;lines:Line[];ms:number};
type DetOptions={thresh?:number;boxThresh?:number;unclipRatio?:number;maxCandidates?:number;minSize?:number};

export function detSize(w:number,h:number):[number,number] {
 const scale=Math.min(1,1600/Math.max(w,h));
 const multiple=(side:number)=>Math.max(32,Math.floor(side*scale/32)*32);
 return [multiple(w),multiple(h)];
}
export function unclip([left,top,right,bottom]:Box,ratio=1.4):Box {
 const w=right-left,h=bottom-top,d=w*h*ratio/(2*(w+h));
 return [left-d,top-d,right+d,bottom+d];
}
export function detBoxes(prob:Float32Array,width:number,height:number,{thresh=.2,boxThresh=.45,unclipRatio=1.4,maxCandidates=3000,minSize=3}:DetOptions={}):Box[] {
 const mask=Uint8Array.from(prob,p=>Number(p>=thresh)),queue=new Int32Array(mask.length),boxes:Box[]=[];
 let candidates=0;
 for(let start=0;start<mask.length&&candidates<maxCandidates;start++){
  if(!mask[start])continue;
  let left=width,top=height,right=0,bottom=0,tail=1;
  queue[0]=start;mask[start]=0;
  for(let head=0;head<tail;head++){
   const p=queue[head],x=p%width,y=Math.floor(p/width);
   left=Math.min(left,x);right=Math.max(right,x+1);top=Math.min(top,y);bottom=Math.max(bottom,y+1);
   for(let dy=Math.max(-1,-y);dy<=Math.min(1,height-1-y);dy++){
    for(let dx=Math.max(-1,-x);dx<=Math.min(1,width-1-x);dx++){
     const next=p+dy*width+dx;
     if(mask[next]){mask[next]=0;queue[tail++]=next;}
    }
   }
  }
  if(right-left<minSize||bottom-top<minSize)continue;
  candidates++;
  let sum=0;
  for(let y=top;y<bottom;y++)for(let x=left;x<right;x++)sum+=prob[y*width+x];
  if(sum/((right-left)*(bottom-top))>=boxThresh)boxes.push(unclip([left,top,right,bottom],unclipRatio));
 }
 return boxes;
}
function checkClasses(classes:number,dictLength:number):void {
 if(classes!==dictLength+2)throw new Error(`OCR recognition model has ${classes} classes; expected ${dictLength+2} for its dictionary.`);
}
export function ctcDecode(logits:Float32Array,steps:number,classes:number,dict:string[]):{text:string;score:number} {
 checkClasses(classes,dict.length);
 let text='',score=0,count=0,previous=0;
 // This model returns probabilities, so the winning value is already the confidence.
 for(let t=0;t<steps;t++){
  const offset=t*classes;let best=0;
  for(let c=1;c<classes;c++)if(logits[offset+c]>logits[offset+best])best=c;
  if(best!==0&&best!==previous){text+=best===classes-1?' ':dict[best-1];score+=logits[offset+best];count++;}
  previous=best;
 }
 return {text:text.trim(),score:count?score/count:0};
}
function rows(lines:Line[]):Line[][] {
 const groups:{top:number;bottom:number;lines:Line[]}[]=[];
 for(const line of [...lines].sort((a,b)=>a.box[1]-b.box[1]||a.box[0]-b.box[0])){
  const [,top,,bottom]=line.box;
  const group=groups.find(g=>Math.min(g.bottom,bottom)-Math.max(g.top,top)>.5*Math.min(g.bottom-g.top,bottom-top));
  if(group){group.lines.push(line);group.bottom=Math.max(group.bottom,bottom);}
  else groups.push({top,bottom,lines:[line]});
 }
 return groups.map(g=>g.lines.sort((a,b)=>a.box[0]-b.box[0]));
}
const cjk='[\\p{Script=Han}\\p{Script=Hiragana}\\p{Script=Katakana}\\p{Script=Hangul}\\p{Script=Bopomofo}]';
const cjkStart=new RegExp('^'+cjk,'u'),cjkEnd=new RegExp(cjk+'$','u');
function rowText(groups:Line[][]):string {
 return groups.map(group=>group.reduce((text,line)=>text+(text&&!(cjkEnd.test(text)&&cjkStart.test(line.text))?' ':'')+line.text,'')).join('\n');
}
// Widest empty band along one axis, as [gap size, cut position].
function widestGap(lines:Line[],start:0|1):[number,number] {
 const spans=lines.map(l=>[l.box[start],l.box[start+2]]).sort((a,b)=>a[0]-b[0]);
 let end=spans[0][1],best:[number,number]=[0,0];
 for(const [from,to] of spans.slice(1)){if(from-end>best[0])best=[from-end,(from+end)/2];end=Math.max(end,to);}
 return best;
}
// Recursive XY-cut: split side-by-side panels at wide vertical gutters before splitting rows, so columns are not interleaved.
function blocks(lines:Line[],lineHeight:number):Line[][] {
 if(lines.length<2||!(lineHeight>0))return [lines];
 const [xGap,x]=widestGap(lines,0),[yGap,y]=widestGap(lines,1);
 const split=(axis:number,at:number)=>[lines.filter(l=>l.box[axis+2]<=at),lines.filter(l=>l.box[axis+2]>at)];
 const tall=(part:Line[])=>Math.max(...part.map(l=>l.box[3]))-Math.min(...part.map(l=>l.box[1]))>1.5*lineHeight;
 const columns=xGap>=1.2*lineHeight?split(0,x):undefined;
 const parts=yGap>=lineHeight?split(1,y):columns&&columns.every(tall)?columns:yGap>0?split(1,y):undefined;
 return parts&&parts.every(part=>part.length)?parts.flatMap(part=>blocks(part,lineHeight)):[lines];
}
function ordered(lines:Line[]):Line[][] {
 const heights=lines.map(l=>l.box[3]-l.box[1]).sort((a,b)=>a-b),lineHeight=heights[heights.length>>1]??0;
 return blocks(lines,lineHeight).flatMap(rows);
}
export function readingOrder(lines:Line[]):string {return rowText(ordered(lines));}

const detMean=[.485,.456,.406],detStd=[.229,.224,.225];
function resize(image:Bitmap,box:Box,width:number,height:number,output:Float32Array,stride:number,offset:number,detection=false):void {
 const [left,top,right,bottom]=box,plane=stride*height,{bgra}=image;
 const sx=(right-left)/width,sy=(bottom-top)/height;
 for(let y=0;y<height;y++){
  const srcY=Math.max(top,Math.min(bottom-1,top+(y+.5)*sy-.5)),y0=Math.floor(srcY),fy=srcY-y0;
  const row0=y0*image.width,row1=Math.min(bottom-1,y0+1)*image.width;
  for(let x=0;x<width;x++){
   const srcX=Math.max(left,Math.min(right-1,left+(x+.5)*sx-.5)),x0=Math.floor(srcX),fx=srcX-x0,x1=Math.min(right-1,x0+1);
   const a=4*(row0+x0),b=4*(row0+x1),c=4*(row1+x0),d=4*(row1+x1),index=offset+y*stride+x;
   for(let ch=0;ch<3;ch++){
    const upper=bgra[a+ch]*(1-fx)+bgra[b+ch]*fx,lower=bgra[c+ch]*(1-fx)+bgra[d+ch]*fx,pixel=upper*(1-fy)+lower*fy;
    output[index+ch*plane]=detection?(pixel/255-detMean[ch])/detStd[ch]:pixel/127.5-1;
   }
  }
 }
}

type Runtime=typeof import('onnxruntime-node');
type Sessions={ort:Runtime;det:InferenceSession;rec:InferenceSession;dict:string[]};
const idleMs=120000,recHeight=48;
export class ScreenOcr {
 private sessions?:Sessions;private timer?:NodeJS.Timeout;private active?:Promise<OcrResult>;private closing?:Promise<void>;
 constructor(private dir:string,private load=()=>import('onnxruntime-node')){}
 async read(image:Bitmap):Promise<OcrResult> {
  if(this.active)throw new Error('A screen text read is already in progress.');
  const {width,height,bgra}=image;
  if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||bgra.length!==width*height*4)throw new Error('Invalid screen bitmap.');
  clearTimeout(this.timer);
  this.active=this.recognize(image);
  try{return await this.active;}
  finally{
   this.active=undefined;
   if(this.sessions&&!this.closing)this.timer=setTimeout(()=>void this.dispose().catch(()=>{}),idleMs).unref();
  }
 }
 dispose():Promise<void> {
  clearTimeout(this.timer);
  return this.closing??=(async()=>{
   await this.active?.catch(()=>{});
   const sessions=this.sessions;this.sessions=undefined;
   if(sessions)await Promise.all([sessions.det.release(),sessions.rec.release()]);
  })().finally(()=>{this.closing=undefined;});
 }
 private async open():Promise<Sessions> {
  const [ort,raw]=await Promise.all([this.load().catch((error:unknown)=>{
   // onnxruntime.dll needs the Microsoft Visual C++ 2015-2022 runtime (x64); a clean Windows install may lack it.
   throw new Error('The text reader could not start. Install the Microsoft Visual C++ Redistributable (x64) from https://aka.ms/vs/17/release/vc_redist.x64.exe, then try again.',{cause:error});
  }),readFile(join(this.dir,'dict.txt'),'utf8')]);
  const dict=raw.replace(/\r?\n$/,'').split(/\r?\n/);
  const options:InferenceSession.SessionOptions={executionProviders:['cpu'],intraOpNumThreads:Math.min(4,Math.max(1,Math.floor(availableParallelism()/2))),graphOptimizationLevel:'all'};
  const det=await ort.InferenceSession.create(join(this.dir,'det.onnx'),options);
  let rec:InferenceSession|undefined;
  try{
   rec=await ort.InferenceSession.create(join(this.dir,'rec.onnx'),options);
   const output=rec.outputMetadata[0],classes=output.isTensor?output.shape.at(-1):undefined;
   if(typeof classes==='number')checkClasses(classes,dict.length);
   return {ort,det,rec,dict};
  }catch(error){await Promise.allSettled([det.release(),rec?.release()]);throw error;}
 }
 private async recognize(image:Bitmap):Promise<OcrResult> {
  const start=performance.now();
  await this.closing;
  const {ort,det,rec,dict}=this.sessions??=await this.open();
  const [w,h]=detSize(image.width,image.height),input=new Float32Array(3*w*h);
  resize(image,[0,0,image.width,image.height],w,h,input,w,0,true);
  const detection=(await det.run({[det.inputNames[0]]:new ort.Tensor('float32',input,[1,3,h,w])}))[det.outputNames[0]];
  const [batch,channels,ph,pw]=detection.dims;
  if(detection.type!=='float32'||detection.dims.length!==4||batch!==1||channels!==1)throw new Error('Unexpected OCR detection output.');
  const sx=image.width/pw,sy=image.height/ph;
  const crops=detBoxes(detection.data as Float32Array,pw,ph).map(([l,t,r,b])=>{
   const box:Box=[Math.max(0,Math.floor(l*sx)),Math.max(0,Math.floor(t*sy)),Math.min(image.width,Math.ceil(r*sx)),Math.min(image.height,Math.ceil(b*sy))];
   const width=Math.min(3200,Math.max(16,Math.round(recHeight*(box[2]-box[0])/(box[3]-box[1]))));
   return {box,width,padded:Math.max(160,Math.ceil(width/32)*32)};
  }).sort((a,b)=>a.padded-b.padded);
  const lines:Line[]=[];
  for(let i=0;i<crops.length;){
   const width=crops[i].padded,group=[];
   while(i<crops.length&&group.length<8&&crops[i].padded===width)group.push(crops[i++]);
   const stride=3*recHeight*width,data=new Float32Array(group.length*stride);
   group.forEach((crop,index)=>resize(image,crop.box,crop.width,recHeight,data,width,index*stride));
   const output=(await rec.run({[rec.inputNames[0]]:new ort.Tensor('float32',data,[group.length,3,recHeight,width])}))[rec.outputNames[0]];
   const [count,steps,classes]=output.dims;
   if(output.type!=='float32'||output.dims.length!==3||count!==group.length)throw new Error('Unexpected OCR recognition output.');
   const scores=output.data as Float32Array;
   group.forEach((crop,index)=>{
    const result=ctcDecode(scores.subarray(index*steps*classes,(index+1)*steps*classes),Math.ceil(steps*crop.width/width),classes,dict);
    if(result.text&&result.score>=.5)lines.push({...result,box:crop.box});
   });
  }
  const groups=ordered(lines),text=rowText(groups);
  const capped=text.slice(0,8000).replace(/[\uD800-\uDBFF]$/,'');
  return {text:capped,lines:groups.flat(),ms:Math.round(performance.now()-start)};
 }
}
