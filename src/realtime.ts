import {likelyQuestion,normalize} from './core';
import type {Transcript} from './shared';
export type RealtimeSettings={pauseMs:number;cooldownMs:number};
export const realtimeDefaults:RealtimeSettings={pauseMs:1500,cooldownMs:6000};
const questionJoinMs=10000;
const questionWords=new Intl.Segmenter([], {granularity:'word'});
export type TranscriptTurn=Transcript&{updatedAt?:number};
export type PendingQuestion={text:string;lastId:string};
export function realtimeSettings(value:unknown,base=realtimeDefaults):RealtimeSettings {const v=value&&typeof value==='object'?value as Partial<RealtimeSettings>:{};const clamp=(n:unknown,fallback:number,min:number,max:number)=>typeof n==='number'&&Number.isFinite(n)?Math.round(Math.min(max,Math.max(min,n))):fallback;return {pauseMs:clamp(v.pauseMs,base.pauseMs,600,3000),cooldownMs:clamp(v.cooldownMs,base.cooldownMs,3000,30000)};}
export function pendingQuestion(entries:readonly TranscriptTurn[],answeredThrough:string,joinMs=questionJoinMs,maxChars=2000,eligible:(entry:TranscriptTurn)=>boolean=entry=>entry.speaker==='Interviewer'):PendingQuestion|undefined {
 const parts:string[]=[];let lastId:string|undefined;
 for(let i=entries.length-1;i>=0;i--){const entry=entries[i],next=entries[i+1];if(entry.id===answeredThrough||!eligible(entry)||next&&next.at-(entry.updatedAt??entry.at)>joinMs)break;const text=entry.text.trim();if(text){lastId??=entry.id;parts.push(text);}}
 if(lastId===undefined||maxChars<=0)return;
 let text=parts.reverse().join(' ');
 if(text.length>maxChars){const start=text.length-maxChars;const segment=questionWords.segment(text).containing(start);text=text.slice(segment&&segment.index<start?segment.index+segment.segment.length:start).trimStart();}
 if(text)return {text,lastId};
}
// Energy VAD + stable transcript/question intent. This is not Smart Turn or a
// semantic completion model. Silence alone does not prove a complete question.
export class TurnGate {
 private speaking=false;private endedAt=0;private changedAt=0;private text='';private offered=new Set<string>();private lastOffer=-Infinity;private bypassCooldown=false;
 voice(active:boolean,now:number):boolean {const started=active&&!this.speaking;this.speaking=active;if(!active)this.endedAt=now;return started;}
 update(text:string,now:number):boolean {const changed=normalize(text)!==normalize(this.text);if(changed){this.text=text;this.changedAt=now;}return changed;}
 allowNext():void {this.offered.delete(normalize(this.text));this.bypassCooldown=true;}
 offer(now:number,settings:RealtimeSettings,enabled:boolean,interviewer:boolean,busy:boolean):string|undefined {const key=normalize(this.text);if(!enabled||!interviewer||busy||this.speaking||now-Math.max(this.endedAt,this.changedAt)<settings.pauseMs||(!this.bypassCooldown&&now-this.lastOffer<settings.cooldownMs)||this.offered.has(key)||!likelyQuestion(this.text))return;this.bypassCooldown=false;this.offered.add(key);this.lastOffer=now;return this.text;}
 reset():void {this.speaking=false;this.endedAt=0;this.changedAt=0;this.text='';this.offered.clear();this.lastOffer=-Infinity;this.bypassCooldown=false;}
}
