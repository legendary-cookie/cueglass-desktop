import type { AssistRequest, Selection, Transcript, CandidateProfile } from './shared';
export function normalize(text:string):string { return text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim(); }
// Question intent for the six main languages (plus German and Japanese). Whisper often drops "?", "¿" and "؟",
// so a question word near the start of any sentence also counts. Not a semantic model: small talk can still slip through.
const questionWords=[
 'what|why|how|when|where|which|who|whose|can you|could you|would you|will you|do you|did you|have you|are you|is there|tell me|describe|explain|walk me|give me|talk me|share',
 'qué|cómo|por qué|cuál|cuáles|cuándo|dónde|quién|quiénes|puedes|podrías|podría|cuéntame|cuentame|háblame|hablame|describe|explica|explícame|\\p{L}+rías',
 "qu'est-ce|est-ce que|comment|pourquoi|quel|quelle|quels|quelles|quand|où|qui|pouvez-vous|pouvez vous|vous pouvez|pourriez-vous|pourriez vous|parlez-moi|parlez moi|décrivez|expliquez|racontez|\\p{L}+riez-vous",
 'что (?:вы|ты|такое|бы|для|было|самое|именно)|как|почему|зачем|какой|какая|какое|какие|когда|где|кто|расскажите|расскажи|опишите|объясните|можете|могли бы',
 'و?(?:ما هي|ما هو|ما الذي|ماذا|لماذا|كيف|هل|متى|أين|اين|أي|اشرح|صف|حدثني|حدّثني|أخبرني|اخبرني|ما)',
 'wie|warum|was'].join('|');
const questionStarts=new RegExp('^(?:(?:so|and|okay|ok|right|alright|well|now|et|alors|bon|y|bueno|entonces|и|а|итак|ну|و|ف)[,\\s]+)*(?:'+questionWords+')(?![\\p{L}\\p{N}])','iu');
const chineseQuestion=/(?:吗|嗎|呢|么|麼)\s*[。.]?$|什么|什麼|怎么|怎麼|为什么|為什麼|如何|哪|谁|誰|多少|请(?:你|您)?(?:介绍|讲|说|谈|描述|解释)|請(?:你|您)?(?:介紹|講|說|談|描述|解釋)|説明して|なぜ|どう|ですか/;
export function likelyQuestion(text:string):boolean { const t=text.trim();if(t.length<(/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Arabic}]/u.test(t)?4:12))return false;if(/[?？؟]\s*$/.test(t)||chineseQuestion.test(t))return true;return t.split(/(?<=[.!。！;；])\s*|[,，]\s+(?=\S)/u).some(sentence=>questionStarts.test(sentence.trim())); }
export class AssistDetector {
 private lastText=''; private changedAt=0; private seen=new Set<string>(); private lastOffer=-Infinity;
 update(text:string,now:number):void { if (normalize(text)!==normalize(this.lastText)) {this.lastText=text;this.changedAt=now;} }
 offer(now:number,enabled:boolean,interviewer:boolean,busy:boolean):string|undefined {
  const key=normalize(this.lastText);
  if(!enabled||!interviewer||busy||now-this.changedAt<1400||now-this.lastOffer<6000||this.seen.has(key)||!likelyQuestion(this.lastText)) return;
  this.seen.add(key);this.lastOffer=now;return this.lastText;
 }
 forget(text:string):void {this.seen.delete(normalize(text));}
 reset():void {this.lastText='';this.seen.clear();this.lastOffer=-Infinity;}
}
export const emptyProfile:CandidateProfile={company:'',role:'',jobDescription:'',resume:'',notes:''};
export function validateProfile(value:CandidateProfile):CandidateProfile {if(!value||Object.keys(emptyProfile).some(key=>typeof value[key as keyof CandidateProfile]!=='string'||value[key as keyof CandidateProfile].length>(key==='resume'?200000:100000)))throw new Error('Candidate details are too large or invalid.');return Object.fromEntries(Object.keys(emptyProfile).map(key=>[key,value[key as keyof CandidateProfile]])) as CandidateProfile;}
export function capContext(question:string,context:string,transcript:Transcript[],max:number,profile?:CandidateProfile,screenText?:string):string {
 const cap=Math.max(1000,Math.min(24000,Math.floor(max)));const q=question.trim().slice(0,Math.floor(cap*.4));
 const fields=[['Notes',context||profile?.notes||''],['Company',profile?.company??''],['Role',profile?.role??''],['Job description',profile?.jobDescription??''],['Resume',profile?.resume??'']];
 const screenLabel="Text read from the candidate's screen by OCR (may contain recognition errors):";
 if(screenText?.trim())fields.unshift([screenLabel,screenText]);
 const block=(label:string,text:string)=>`<reference label="${label===screenLabel?'Screen text':label}" untrusted="true">\n${label===screenLabel?screenLabel+'\n':''}${JSON.stringify(text).replace(/</g,'\\u003c')}\n</reference>\n`;
 const historyLabel='Recent conversation (untrusted reference):\n',questionLabel='\nQuestion to answer:\n';const overhead=fields.map(([label])=>block(label,'')).join('').length+historyLabel.length+questionLabel.length+q.length;
 const available=Math.max(0,cap-overhead),conversation=transcript.slice(-60).map(t=>`${t.speaker}: ${t.text}`).join('\n');const reserved=Math.min(conversation.length,Math.floor(available*.4));let room=available-reserved;
 // Higher priority fields consume the budget before the resume. JSON quoting prevents reference delimiters in user text from becoming markup.
 const blocks=fields.map(([label,text])=>{let quoted=block(label,text.trim());const extra=quoted.length-block(label,'').length;if(extra>room){let low=0,high=text.length;while(low<high){const mid=Math.ceil((low+high)/2);if(block(label,text.slice(0,mid)).length-block(label,'').length<=room)low=mid;else high=mid-1;}quoted=block(label,text.slice(0,low));}room-=quoted.length-block(label,'').length;return quoted;}).join('');
 const history=conversation.slice(Math.max(0,conversation.length-reserved-room));
 return `${blocks}${historyLabel}${history}${questionLabel}${q}`;
}
export function route(selections:Selection[],allowPaid:boolean):Selection[] {
 const unique=[...new Map(selections.map(s=>[`${s.provider}:${s.model}`,s])).values()];
 if(!unique.length||unique.length>3) throw new Error('Select between one and three independent answers.');
 if(unique.some(s=>!s.model||s.model.length>160)) throw new Error('Choose an available model.');
 if(!allowPaid&&unique.some(s=>s.provider!=='chatgpt'&&s.provider!=='practice')) throw new Error('Enable paid provider requests for this session first.');
 return unique;
}
export function validateRequest(r:AssistRequest):void {
 if(typeof r.question!=='string'||!r.question.trim()||r.question.length>12000) throw new Error('Enter a question under 12,000 characters.');
 if(r.profile)validateProfile(r.profile);
 if(typeof r.context!=='string'||r.context.length>100000||!Array.isArray(r.transcript)||r.transcript.length>1000) throw new Error('Session context is too large.');
 if(r.transcript.some(t=>!['You','Interviewer'].includes(t.speaker)||typeof t.text!=='string'||t.text.length>12000)) throw new Error('Invalid transcript entry.');
 if(!Number.isInteger(r.maxRequests)||r.maxRequests<1||r.maxRequests>100||!Number.isFinite(r.maxContext)||r.maxContext<1000||r.maxContext>24000||!Number.isFinite(r.maxOutput)||r.maxOutput<128||r.maxOutput>2048) throw new Error('Invalid usage limits.');
}
export class CaptureControl {
 state:'stopped'|'recording'|'paused'='stopped';
 source:'microphone'|'system'='microphone';
 set(next:'stopped'|'recording'|'paused',source:'microphone'|'system',consent:boolean):void {
  if(next==='recording'&&!consent) throw new Error('Confirm permission to capture audio for this session.');
  if(next==='paused'&&this.state==='stopped') throw new Error('Start audio before pausing.');
  this.state=next;this.source=source;
 }
 hide():void {if(this.state==='recording')this.state='paused';}
}
