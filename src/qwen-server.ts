import {spawn} from 'node:child_process';
import type {ChildProcess} from 'node:child_process';
import {randomBytes} from 'node:crypto';
import {createServer} from 'node:net';
import {basename} from 'node:path';
import {availableParallelism,constants,setPriority} from 'node:os';
import {whisperThreads} from './languages';
import type {SpeechLanguage} from './languages';
const startError=(model:string)=>`Qwen speech engine could not start. It needs about ${qwenBackend(model)==='qwen3-1.7b'?5:3} GB of free memory and the Microsoft Visual C++ Redistributable (x64); otherwise choose Balanced in Speech presets.`;
function loadingPause(signal:AbortSignal):Promise<void>{return new Promise((resolve,reject)=>{const abort=()=>{clearTimeout(timer);reject(signal.reason);};const timer=setTimeout(()=>{signal.removeEventListener('abort',abort);resolve();},250);signal.addEventListener('abort',abort,{once:true});if(signal.aborted)abort();});}
async function freePort():Promise<number>{const server=createServer();return new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',()=>{const address=server.address();server.close(error=>{if(error)reject(error);else if(address&&typeof address!=='string')resolve(address.port);else reject(new Error('Could not reserve a local port'));});});});}
export class QwenServer {
 private child?:ChildProcess;private starting?:Promise<void>;private lifetime?:AbortController;private url='';private key='';
 constructor(private executable:string,private model:string,private spawner:typeof spawn=spawn,private fetcher:typeof fetch=fetch,private port:()=>Promise<number>=freePort){}
 prewarm():Promise<void>{if(this.starting)return this.starting;if(this.child&&!this.lifetime?.signal.aborted)return Promise.resolve();const task=this.start();this.starting=task;void task.finally(()=>{if(this.starting===task)this.starting=undefined;}).catch(()=>{});return task;}
 private async start():Promise<void>{const lifetime=new AbortController();this.lifetime=lifetime;const timeout=setTimeout(()=>lifetime.abort(),120000);let child:ChildProcess|undefined;
  try{const port=await this.port();lifetime.signal.throwIfAborted();this.url=`http://127.0.0.1:${port}`;this.key=randomBytes(32).toString('hex');
   child=this.spawner(this.executable,['--server','--host','127.0.0.1','--port',String(port),'--backend',qwenBackend(this.model),'-m',this.model,'-t',String(whisperThreads(availableParallelism())),'--api-keys',this.key,'--lid-backend','off'],{windowsHide:true,stdio:'ignore',shell:false});this.child=child;
   child.once('error',()=>lifetime.abort());child.once('exit',()=>lifetime.abort());if(child.pid)try{setPriority(child.pid,constants.priority.PRIORITY_BELOW_NORMAL);}catch{ /* Thread cap still applies. */ }
   const signal=lifetime.signal;
   while(true){signal.throwIfAborted();try{const response=await this.fetcher(this.url+'/health',{signal});if(response.status===200){signal.throwIfAborted();return;}if(response.status!==503)throw new Error(startError(this.model));}catch{signal.throwIfAborted();}await loadingPause(signal);}
  }catch{lifetime.abort();child?.kill();if(this.child===child)this.child=undefined;throw new Error(startError(this.model));}finally{clearTimeout(timeout);}
 }
 async transcribe(wav:Buffer,language:SpeechLanguage):Promise<string>{await this.prewarm();const form=new FormData();form.append('file',new Blob([new Uint8Array(wav)],{type:'audio/wav'}),'audio.wav');form.append('response_format','json');if(language!=='auto')form.append('language',language);
  const signal=AbortSignal.any([this.lifetime!.signal,AbortSignal.timeout(60000)]);const response=await this.fetcher(this.url+'/v1/audio/transcriptions',{method:'POST',headers:{Authorization:'Bearer '+this.key},body:form,signal});if(!response.ok)throw new Error('Local Qwen transcription stopped or failed.');const result=await response.json();if(typeof result.text!=='string')throw new Error('Invalid local speech response.');return result.text.replace(/^\s*language\s+[^<>]+<asr_text>\s*/i,'').trim();
 }
 stop():void{this.lifetime?.abort();this.child?.kill();this.child=undefined;}
}

// CrispASR names the 0.6B backend 'qwen3' and the 1.7B one 'qwen3-1.7b'.
export function qwenBackend(model:string):'qwen3'|'qwen3-1.7b'{return /qwen3-asr-1\.7b/i.test(basename(model))?'qwen3-1.7b':'qwen3';}
