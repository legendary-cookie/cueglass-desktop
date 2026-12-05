import { describe,it,expect } from 'vitest';
import { Runner } from '../src/runner';
import type { AnswerEvent,AssistRequest } from '../src/shared';
const base:AssistRequest={question:'How do you handle ambiguity?',context:'',transcript:[],selections:[{provider:'practice',model:'offline-coach'}],compare:false,shareText:false,allowPaid:false,maxRequests:20,maxContext:8000,maxOutput:600};
async function until(fn:()=>boolean):Promise<void>{for(let i=0;i<100&&!fn();i++)await new Promise(resolve=>setTimeout(resolve,5));expect(fn()).toBe(true);}
describe('assistance execution',()=>{
 it('isolates provider failures while retaining a successful independent answer',async()=>{const events:AnswerEvent[]=[];const run=new Runner(async()=>'',()=>true,e=>events.push(e),async function*(request){if(request.provider==='claude')throw new Error('Fixture failure');yield {delta:'Success'};yield {done:true,input:3,output:1};});await run.start({...base,selections:[{provider:'practice',model:'offline-coach'},{provider:'claude',model:'fixture-only'}],shareText:true,allowPaid:true});await until(()=>events.filter(e=>['done','error'].includes(e.kind)).length===2);expect(events.filter(e=>e.kind==='done')).toHaveLength(1);expect(events.find(e=>e.kind==='error')?.text).toContain('Fixture failure');expect(run.usage).toEqual({input:3,output:1});});
 it('enforces session-text consent before any provider credential is accessed',async()=>{let accessed=false;const r=new Runner(async()=>{accessed=true;return '';},()=>true,()=>{});await expect(r.start({...base,selections:[{provider:'chatgpt',model:'fixture-only'}]})).rejects.toThrow('session text');expect(accessed).toBe(false);expect(r.requestCount).toBe(0);});
 it('requires both sharing consents and validates screen text before starting a request',async()=>{
  const runner=new Runner(async()=>'',()=>true,()=>{});
  const request={...base,screenText:'Local screen text',shareText:true,shareScreen:true};
  await expect(runner.start({...request,shareScreen:false})).rejects.toThrow('screen text');
  await expect(runner.start({...request,shareText:false})).rejects.toThrow('session text');
  await expect(runner.start({...request,screenText:'x'.repeat(8001)})).rejects.toThrow('8,000');
  await expect(runner.start({...request,screenText:42 as unknown as string})).rejects.toThrow('string');
  expect(runner.requestCount).toBe(0);
 });
 it('includes shared OCR before the question and budgets it with other context',async()=>{
  const prompts:string[]=[];
  const runner=new Runner(async()=>'',()=>true,()=>{},async function*(request){prompts.push(request.prompt);yield {done:true};});
  const request={...base,selections:[{provider:'chatgpt' as const,model:'fixture-only'}],shareText:true,maxContext:1000};
  const label="Text read from the candidate's screen by OCR (may contain recognition errors):";
  await runner.start(request);await until(()=>prompts.length===1);
  expect(prompts[0]).not.toContain(label);
  await runner.start({...request,shareScreen:true,screenText:'Visible on screen '+('<OCR>\n').repeat(1000)});await until(()=>prompts.length===2);
  expect(prompts[1]).toContain(label);
  expect(prompts[1]).toContain('Visible on screen');
  expect(prompts[1]).not.toContain('<OCR>');
  expect(prompts[1].indexOf(label)).toBeLessThan(prompts[1].indexOf(base.question));
  expect(prompts[1].slice(prompts[1].indexOf('<reference')).length).toBeLessThanOrEqual(1000);
 });
 it('rejects invalid usage caps before starting a request',async()=>{const r=new Runner(async()=>'',()=>true,()=>{});await expect(r.start({...base,maxOutput:999999})).rejects.toThrow('usage limits');await expect(r.start({...base,maxRequests:0})).rejects.toThrow('usage limits');expect(r.requestCount).toBe(0);});
 it('deduplicates concurrent identical questions, cancels old work and allows manual retry',async()=>{const events:AnswerEvent[]=[];const runner=new Runner(async()=>'',()=>true,e=>events.push(e),async function*(r){yield {delta:'Partial'};await new Promise(resolve=>setTimeout(resolve,25));if(r.signal.aborted)throw new DOMException('Canceled','AbortError');yield {done:true};});const id=await runner.start(base);await expect(runner.start(base)).rejects.toThrow('already');await until(()=>events.some(e=>e.kind==='delta'));runner.cancel();await until(()=>events.some(e=>e.run===id&&e.kind==='error'));expect(events.some(e=>e.run===id&&e.kind==='done')).toBe(false);await expect(runner.start(base)).resolves.toBeTypeOf('string');runner.cancel();});
 it('reserves independent and comparison requests against the session cap',async()=>{const r=new Runner(async()=>'',()=>true,()=>{},async function*(){yield {done:true};});await expect(r.start({...base,selections:[{provider:'practice',model:'a'},{provider:'practice',model:'b'}],compare:true,maxRequests:2})).rejects.toThrow('limit');expect(r.requestCount).toBe(0);});
 it('compares only completed answers and uses a bounded comparison context',async()=>{const events:AnswerEvent[]=[];const prompts:string[]=[];const r=new Runner(async()=>'',()=>true,e=>events.push(e),async function*(request){prompts.push(request.prompt);yield {delta:'x'.repeat(600)};yield {done:true};});await r.start({...base,selections:[{provider:'practice',model:'a'},{provider:'practice',model:'b'}],compare:true,maxContext:1000});await until(()=>events.some(e=>e.key==='comparison'&&e.kind==='done'));expect(prompts).toHaveLength(3);expect(prompts[2].length).toBeLessThanOrEqual(1000);expect(r.requestCount).toBe(3);});
 it('includes all three completed answers when they fit the comparison budget',async()=>{
  const events:AnswerEvent[]=[];const prompts:string[]=[];const answers=['a','b','c'].map(c=>c.repeat(1800));
  const r=new Runner(async()=>'',()=>true,e=>events.push(e),async function*(request){prompts.push(request.prompt);yield {delta:answers[prompts.length-1]??'Comparison'};yield {done:true};});
  await r.start({...base,selections:['a','b','c'].map(model=>({provider:'practice',model})),compare:true});
  await until(()=>events.some(e=>e.key==='comparison'&&e.kind==='done'));
  for(const answer of answers)expect(prompts[3]).toContain(answer);
  expect(prompts[3].length).toBeLessThanOrEqual(base.maxContext);
 });
 it('rejects unknown models and caps excessive output locally',async()=>{const unknown=new Runner(async()=>'',()=>false,()=>{});await expect(unknown.start(base)).rejects.toThrow('available model');const events:AnswerEvent[]=[];const r=new Runner(async()=>'',()=>true,e=>events.push(e),async function*(){yield {delta:'x'.repeat(4000)};yield {done:true};});await r.start(base);await until(()=>events.some(e=>e.kind==='error'));expect(events.find(e=>e.kind==='error')?.text).toContain('length cap');});
});
