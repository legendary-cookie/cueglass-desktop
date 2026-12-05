import {existsSync} from 'node:fs';
import {join} from 'node:path';
import {describe,expect,it} from 'vitest';
import {ctcDecode,detBoxes,detSize,readingOrder,ScreenOcr,unclip} from '../src/ocr';

describe('screen OCR',()=>{
 it('decodes CTC blanks, repeats and the appended space',()=>{
  const steps=[0,1,1,0,1,3,3,2,0],classes=4;
  const scores=Float32Array.from(steps.flatMap(best=>Array.from({length:classes},(_,i)=>i===best?.875:0)));
  expect(ctcDecode(scores,steps.length,classes,['A','B'])).toEqual({text:'AA B',score:.875});
  expect(()=>ctcDecode(scores,steps.length,classes,['A'])).toThrow('expected 3');
 });
 it('detects separate components and drops low-score and tiny boxes',()=>{
  const width=16,height=12,prob=new Float32Array(width*height);
  const fill=(x:number,y:number,w:number,h:number,score:number)=>{for(let row=y;row<y+h;row++)prob.fill(score,row*width+x,row*width+x+w);};
  fill(1,1,3,3,.9);fill(8,2,4,3,.7);fill(2,7,4,3,.3);fill(14,10,1,1,.9);
  expect(detBoxes(prob,width,height,{unclipRatio:0})).toEqual([[1,1,4,4],[8,2,12,5]]);
  expect(detBoxes(prob,width,height,{maxCandidates:1})).toEqual([unclip([1,1,4,4])]);
 });
 it('expands all sides using the box area and perimeter',()=>{
  expect(unclip([10,20,30,40])).toEqual([3,13,37,47]);
 });
 it('groups by vertical overlap and joins adjacent CJK without a space',()=>{
  expect(readingOrder([
   {text:'world',score:1,box:[40,24,72,35]},
   {text:'界',score:1,box:[20,1,30,13]},
   {text:'Hello',score:1,box:[0,25,30,36]},
   {text:'世界',score:1,box:[0,0,18,11]}
  ])).toBe('世界界\nHello world');
 });
 it('limits detection dimensions and aligns them to 32 pixels',()=>{
  expect(detSize(3840,2160)).toEqual([1600,896]);
  expect(detSize(97,321)).toEqual([96,320]);
  expect(detSize(10,20)).toEqual([32,32]);
 });
});

const dir=join('bundled','ocr');
it.skipIf(!existsSync(join(dir,'det.onnx')))('opens the pinned sessions and reads no text from a white bitmap',async()=>{
 const ort=await import('onnxruntime-node');
 const options={executionProviders:['cpu'],intraOpNumThreads:1};
 for(const [file,shape,outputDims] of [['det.onnx',[1,3,96,320],[1,1,96,320]],['rec.onnx',[2,3,48,160],[2,20,18710]]] as const){
  const session=await ort.InferenceSession.create(join(dir,file),options);
  try{
   expect(session.inputNames).toEqual(['x']);
   expect(session.outputNames).toEqual(['fetch_name_0']);
   const dynamic=expect.any(String);
   expect(session.inputMetadata[0]).toMatchObject({type:'float32',shape:[dynamic,3,file==='det.onnx'?dynamic:48,dynamic]});
   const {fetch_name_0:output}=await session.run({x:new ort.Tensor('float32',new Float32Array(shape.reduce<number>((a,b)=>a*b,1)),shape)});
   expect(output.dims).toEqual(outputDims);
  }finally{await session.release();}
 }
 const ocr=new ScreenOcr(dir);
 try{
  const bitmap={width:320,height:96,bgra:Buffer.alloc(320*96*4,255)};
  const read=ocr.read(bitmap);
  await expect(ocr.read(bitmap)).rejects.toThrow('already in progress');
  await expect(read).resolves.toMatchObject({text:'',lines:[]});
 }finally{await ocr.dispose();}
},15000);
it('reads side-by-side panels one at a time instead of interleaving their rows',()=>{
 const line=(text:string,left:number,top:number):{text:string;score:number;box:[number,number,number,number]}=>({text,score:1,box:[left,top,left+300,top+16]});
 expect(readingOrder([line('Title bar',0,0),line('Problem line 1',0,40),line('def solve():',400,40),line('Problem line 2',0,60),line('  return 1',400,60)]))
  .toBe('Title bar\nProblem line 1\nProblem line 2\ndef solve():\n  return 1');
 expect(readingOrder([line('Name',0,0),line('Ada',340,0)])).toBe('Name Ada');
});
it('does not recurse forever on zero-height boxes',()=>{
 expect(readingOrder([{text:'a',score:1,box:[0,5,10,5]},{text:'b',score:1,box:[20,5,30,5]}])).toBe('a\nb');
});
