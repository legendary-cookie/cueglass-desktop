/* global document */
// Records the "set up and use Cueglass" tutorial through the real UI, with captions.
// Usage (after `npm run build`, with bundled/whisper and bundled/qwen present):
//   DS_KEY=<deepseek key> node scripts/tutorial-video.mjs evidence/audio/tutorial.mp4
// An interviewer video plays in ffplay; Cueglass listens to ffplay only and answers after each question.
// Writes evidence/tutorial/: report.json, frames/ (screencast + list.txt) and timing to add the interviewer audio.
// The key is typed into a masked field only and is removed from the report.
import {_electron as electron} from 'playwright';
import {resolve,join} from 'node:path';
import {mkdir,rm,writeFile} from 'node:fs/promises';
import {spawn} from 'node:child_process';
const key=process.env.DS_KEY;if(!key)throw new Error('DS_KEY missing');
const video=resolve(process.argv[2]??'evidence/audio/tutorial.mp4');
const out=resolve(process.env.OUT_DIR??'evidence/tutorial');await rm(out,{recursive:true,force:true});await mkdir(join(out,'frames'),{recursive:true});
const profileName='tutorial';const profile=resolve('test-user-data',profileName);
await rm(profile,{recursive:true,force:true});await mkdir(profile,{recursive:true});
await writeFile(join(profile,'ui-preferences.json'),JSON.stringify({compact:false,topmost:false,opacity:1,transparent:false,textSize:15,bounds:{x:700,y:30,width:1000,height:800}}));
const app=await electron.launch({executablePath:resolve('node_modules/electron/dist/electron.exe'),args:['.','--smoke',`--smoke-profile=${profileName}`],cwd:process.cwd(),timeout:30000});
const report={video,events:[],transcript:[],answers:[],errors:[]};const t0=Date.now();const at=()=>+((Date.now()-t0)/1000).toFixed(1);
const log=(name,data={})=>{report.events.push({t:at(),name,...data});console.log(`[${at()}s]`,name,JSON.stringify(data).slice(0,200));};
const page=await app.firstWindow();page.on('pageerror',e=>report.errors.push(String(e)));
const frames=[];const cdp=await page.context().newCDPSession(page);cdp.on('Page.screencastFrame',async f=>{frames.push({data:f.data,t:f.metadata.timestamp});await cdp.send('Page.screencastFrameAck',{sessionId:f.sessionId}).catch(()=>{});});
// Caption bar at the bottom; `hold` is how long a viewer gets to read it.
const caption=async(text,hold=2600)=>{await page.evaluate(t=>{let c=document.getElementById('demo-caption');if(!c){c=document.createElement('div');c.id='demo-caption';c.style.cssText='position:fixed;left:50%;bottom:40px;transform:translateX(-50%);z-index:99999;background:rgba(20,28,45,.94);color:#fff;font:600 17px Segoe UI;padding:10px 18px;border-radius:10px;max-width:92%;text-align:center;pointer-events:none;box-shadow:0 6px 20px rgba(0,0,0,.25)';document.body.append(c);}c.textContent=t;c.hidden=!t;},text);if(hold)await page.waitForTimeout(hold);};
const tab=async name=>{await page.locator(`[data-tab="${name}"]`).click();await page.waitForTimeout(500);};
const show=async selector=>{await page.locator(selector).first().scrollIntoViewIfNeeded().catch(()=>{});await page.waitForTimeout(700);};
const slowType=async(selector,text)=>{await page.locator(selector).fill('');await page.locator(selector).pressSequentially(text,{delay:4});};
let player;
try{
 await page.waitForTimeout(1500);await cdp.send('Page.startScreencast',{format:'jpeg',quality:82,everyNthFrame:1});
 await caption('Cueglass · how to set up and use it (about 3 minutes)',3200);
 await tab('session');await show('#first-run');await caption('First run · this checklist shows what is left to set up',3000);
 // 1. Connect an AI provider.
 await tab('accounts');await caption('Step 1 · Accounts · connect an AI provider. This video uses a DeepSeek API key.',3200);
 const keyField=page.getByLabel('DeepSeek API key');if(await keyField.getAttribute('type')!=='password')throw new Error('Key field not masked; refusing to record the key');
 await keyField.scrollIntoViewIfNeeded();const card=keyField.locator("xpath=ancestor::*[.//*[contains(@class,'provider-avatar')]][1]");
 await caption('Paste your key (it stays hidden and is stored encrypted on this computer), then Save',0);await keyField.fill(key);await page.waitForTimeout(1800);
 await card.getByRole('button',{name:'Save'}).click();await page.waitForTimeout(1500);
 await caption('Test connection checks the key before your interview',0);await card.getByRole('button',{name:/^Test/}).click();await page.waitForTimeout(3500);
 log('connected',{card:(await card.innerText()).replace(/\s+/g,' ').replace(key,'[key]').slice(0,160)});
 // 2. Prep.
 await tab('prep');await caption('Step 2 · Prep · add the company, role, job description and your resume. Answers use them.',0);
 await slowType('#company','Northwind Logistics');await slowType('#role','Senior Backend Engineer');
 await slowType('#job-description','Own high-throughput order and shipment APIs (Go/Python, Postgres, Kafka). Lead incident response, mentor engineers, improve p99 latency. Nice to have: rate limiting.');
 await page.locator('#resume').fill('Alex Chen, 7 years backend. Acme Retail: moved checkout to an event-driven Kafka pipeline, p99 420ms -> 180ms; ran on-call; resolved a payments vs checkout dispute over retry semantics with a shared idempotency RFC. StartupX: Postgres inventory API, 3x throughput via batching and read replicas.');
 await page.waitForTimeout(1500);
 // 3. Speech and languages.
 await tab('controls');await show('#speech-language');await caption('Step 3 · Controls · speech. Pick the interview language for the best accuracy, or Auto.',3400);
 if(!(await page.locator('#mixed-speech').isChecked()))await page.locator('#mixed-speech').check();
 await caption('Here the interviewer switches to Chinese, so Auto with mixed languages is on',3000);
 await show('#speech-presets');await caption('Best accuracy (Qwen3-ASR) is the default. It runs on this computer; audio never leaves it.',3600);
 await caption('Older or slower PC? Choose Balanced or Fast.',2600);
 log('speech',{models:await page.evaluate(async()=>(await window.cue.speechModels()).filter(m=>m.selected).map(m=>m.id))});
 await show('#paid');await caption('Allow paid requests and set a request budget',0);await page.locator('#paid').check();await page.locator('#max-requests').fill('30');await page.locator('#max-requests').blur();await page.waitForTimeout(2200);
 // 4. Model for answers.
 await tab('session');await caption('Step 4 · Session · choose the answer model. deepseek-flash in Fast mode answers in about a second.',0);
 await page.getByLabel('Provider for answer 1').selectOption('deepseek');await page.waitForTimeout(1200);
 await page.getByLabel('Model for answer 1').selectOption('deepseek-flash');await page.getByLabel('Generation mode for answer 1').selectOption('fast');
 await page.locator('#share-text').check();await page.waitForTimeout(2600);
 // 5. Listen to the call.
 player=spawn('ffplay',['-autoexit','-window_title','Interviewer - mock call','-x','640','-y','360','-left','20','-top','60','-loglevel','error',video],{stdio:'ignore'});
 const playStart=Date.now();report.playStartEpoch=playStart/1000;log('interviewer video playing');
 await tab('controls');await show('#audio-source');await caption('Step 5 · Join your call, then choose the meeting app as the audio source (here: the interviewer video)',0);
 let option='';for(let i=0;i<20&&!option;i++){await page.locator('#refresh-audio').click();await page.waitForTimeout(500);option=await page.locator('#audio-source').evaluate(s=>[...s.options].find(o=>/ffplay|Interviewer - mock call/i.test(o.text))?.value??'');}
 if(!option)throw new Error('ffplay never appeared as an audio source');
 await page.locator('#audio-source').selectOption(option);await page.locator('#audio-consent').check();await page.locator('#start-audio').click();log('capture started');
 await tab('session');const auto=page.locator('#auto');if(!(await auto.isChecked()))await auto.check();
 const drawer=page.locator('#conversation-details');if(!(await drawer.evaluate(d=>d.open)))await drawer.locator('summary').click();
 await caption('Step 6 · Realtime is on · Cueglass answers after each question, nothing to type',0);
 const ended=new Promise(r=>player.on('exit',r));let endedAt=0;ended.then(()=>{endedAt=Date.now();});const deadline=Date.now()+150000;
 const seen=new Set();let lastTranscript='';
 while(Date.now()<deadline&&!(endedAt&&Date.now()-endedAt>8000)){
  const snap=await page.evaluate(()=>({transcript:document.querySelector('#transcript')?.innerText??'',cards:[...document.querySelectorAll('.answer-card')].map(c=>({state:c.dataset.state,text:c.innerText}))}));
  if(snap.transcript!==lastTranscript){lastTranscript=snap.transcript;log('transcript',{tail:snap.transcript.split('\n').filter(Boolean).slice(-1).join('')});}
  for(const c of snap.cards){const id=c.text.slice(0,120);if(c.state==='complete'&&!seen.has(id)){seen.add(id);report.answers.push({t:at(),text:c.text.slice(0,600)});log('answer complete');}}
  if(seen.size===1&&!report.copyShown){report.copyShown=true;await caption('Each card shows the question, a direct answer and points. Copy puts it on the clipboard.',0);}
  await page.waitForTimeout(400);
 }
 report.transcript=lastTranscript.split('\n').filter(Boolean);
 await tab('controls');await show('#stop-audio');await caption('Step 7 · When the call ends, Stop listening. The speech engine closes and frees its memory.',0);await page.locator('#stop-audio').click().catch(()=>{});await page.waitForTimeout(2600);
 await caption('Tips · the Hide shortcut hides the overlay; it is excluded from screen sharing where Windows supports it',3400);
 await caption('That is it · connect, prep, pick speech, choose a model, listen',3000);
}catch(e){report.errors.push(String(e));console.log('ERROR',String(e));await page.screenshot({path:join(out,'error.png')}).catch(()=>{});}
finally{player?.kill();await cdp.send('Page.stopScreencast').catch(()=>{});await app.close();
 let list='';for(let i=0;i<frames.length;i++){const name=`f${String(i).padStart(5,'0')}.jpg`;await writeFile(join(out,'frames',name),Buffer.from(frames[i].data,'base64'));const d=i+1<frames.length?Math.min(120,Math.max(.03,frames[i+1].t-frames[i].t)):2;list+=`file '${name}'\nduration ${d.toFixed(3)}\n`;}
 if(frames.length)list+=`file 'f${String(frames.length-1).padStart(5,'0')}.jpg'\n`;await writeFile(join(out,'frames','list.txt'),list);
 report.firstFrameEpoch=frames[0]?.t;report.totalSeconds=at();
 await writeFile(join(out,'report.json'),JSON.stringify(report,null,1).split(key).join('[key]'));
 await rm(profile,{recursive:true,force:true});console.log('ERRORS',JSON.stringify(report.errors),'FRAMES',frames.length,'ANSWERS',report.answers.length);}
