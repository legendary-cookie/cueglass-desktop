/* global document */
// Real-audio interview test. Plays a spoken "interviewer" video in ffplay; Cueglass captures ffplay's
// audio (per-app WASAPI loopback), transcribes locally with Whisper and answers after speech pauses.
// Usage (after `npm run build`, with bundled/whisper present; SPEECH_MODEL=small-q5_1 picks Accent mode):
//   DS_KEY=<deepseek key> node scripts/audio-interview-smoke.mjs evidence/audio/interviewer.mp4
// Writes evidence/audio-run/: report.json, screenshots, screencast frames + timing for the composite video.
// The interviewer audio plays out loud on the default output device.
import {_electron as electron} from 'playwright';
import {resolve,join} from 'node:path';
import {mkdir,rm,writeFile} from 'node:fs/promises';
import {spawn} from 'node:child_process';
const key=process.env.DS_KEY;if(!key)throw new Error('DS_KEY missing');
const video=resolve(process.argv[2]??'evidence/audio/interviewer.mp4');
const out=resolve(process.env.OUT_DIR??'evidence/audio-run');await rm(out,{recursive:true,force:true});await mkdir(join(out,'frames'),{recursive:true});
const profileName='audio-interview';const profile=resolve('test-user-data',profileName);
await rm(profile,{recursive:true,force:true});await mkdir(profile,{recursive:true});
await writeFile(join(profile,'ui-preferences.json'),JSON.stringify({compact:false,topmost:false,opacity:1,transparent:false,textSize:15,bounds:{x:700,y:30,width:1000,height:800}}));
// CUE_EXE=<installed Cueglass.exe> tests an installed copy instead of this source tree.
const installed=process.env.CUE_EXE;const app=await electron.launch({executablePath:installed?resolve(installed):resolve('node_modules/electron/dist/electron.exe'),args:[...(installed?[]:['.']),'--smoke',`--smoke-profile=${profileName}`],cwd:process.cwd(),timeout:60000});
const report={video,events:[],transcript:[],answers:[],errors:[]};const t0=Date.now();const at=()=>+((Date.now()-t0)/1000).toFixed(1);
const log=(name,data={})=>{report.events.push({t:at(),name,...data});console.log(`[${at()}s]`,name,JSON.stringify(data).slice(0,240));};
app.process().stderr.on('data',d=>{const t=String(d);if(/DIAG/.test(t))console.log('MAINERR',t.trim().slice(0,300));});
const page=await app.firstWindow();report.exe=installed??'source tree';page.on('pageerror',e=>report.errors.push(String(e)));page.on('crash',()=>report.errors.push('renderer crash'));
const frames=[];const cdp=await page.context().newCDPSession(page);cdp.on('Page.screencastFrame',async f=>{frames.push({data:f.data,t:f.metadata.timestamp});await cdp.send('Page.screencastFrameAck',{sessionId:f.sessionId}).catch(()=>{});});
const caption=async(text)=>{await page.evaluate(t=>{let c=document.getElementById('demo-caption');if(!c){c=document.createElement('div');c.id='demo-caption';c.style.cssText='position:fixed;left:50%;bottom:44px;transform:translateX(-50%);z-index:99999;background:rgba(20,28,45,.92);color:#fff;font:600 16px Segoe UI;padding:9px 16px;border-radius:10px;max-width:92%;text-align:center;pointer-events:none';document.body.append(c);}c.textContent=t;c.hidden=!t;},text);};
const tab=name=>page.locator(`[data-tab="${name}"]`).click();
let player;
try{
 await page.waitForTimeout(1500);await cdp.send('Page.startScreencast',{format:'jpeg',quality:80,everyNthFrame:1});
 // Setup through the UI, as a user would.
 await caption('Setup · DeepSeek key, Prep, model');await tab('accounts');
 const keyField=page.getByLabel('DeepSeek API key');if(await keyField.getAttribute('type')!=='password')throw new Error('Key field not masked');
 await keyField.scrollIntoViewIfNeeded();await keyField.fill(key);const card=keyField.locator("xpath=ancestor::*[.//*[contains(@class,'provider-avatar')]][1]");
 await card.getByRole('button',{name:'Save'}).click();await page.waitForTimeout(1200);
 await tab('prep');await page.locator('#company').fill('Northwind Logistics');await page.locator('#role').fill('Senior Backend Engineer');
 await page.locator('#job-description').fill('Own high-throughput order and shipment APIs (Go/Python, Postgres, Kafka). Lead incident response, mentor engineers, improve p99 latency. Nice to have: rate limiting.');
 await page.locator('#resume').fill('Alex Chen, 7 years backend. Acme Retail: moved checkout to an event-driven Kafka pipeline, p99 420ms -> 180ms; ran on-call; resolved a payments vs checkout dispute over retry semantics with a shared idempotency RFC. StartupX: Postgres inventory API, 3x throughput via batching and read replicas.');
 await tab('session');await page.getByLabel('Provider for answer 1').selectOption('deepseek');await page.waitForTimeout(1200);
 await page.getByLabel('Model for answer 1').selectOption('deepseek-flash');await page.getByLabel('Generation mode for answer 1').selectOption('fast');
 await page.locator('#share-text').check();
 await tab('controls');await page.locator('#paid').check();await page.locator('#max-requests').fill('30');await page.locator('#max-requests').blur();
 if(!(await page.locator('#mixed-speech').isChecked()))await page.locator('#mixed-speech').check();
 if(process.env.SPEECH_MODEL)await page.evaluate(async id=>{await window.cue.selectSpeechModel(id);},process.env.SPEECH_MODEL); report.appVersion=(await page.evaluate(()=>window.cue.status())).version;report.speechModels=await page.evaluate(async()=>(await window.cue.speechModels()).filter(m=>m.selected).map(m=>m.id));
 log('setup done',{models:await page.evaluate(async()=>(await window.cue.speechModels()).filter(m=>m.selected).map(m=>m.id))});
 // Start the "call".
 player=spawn('ffplay',['-autoexit','-window_title','Interviewer - mock call','-x','640','-y','360','-left','20','-top','60','-loglevel','error',video],{stdio:'ignore'});
 const playStart=Date.now();report.playStartEpoch=playStart/1000;log('interviewer video playing');
 await caption('Interviewer video playing in ffplay · selecting it as the audio source');
 let option='';for(let i=0;i<20&&!option;i++){await page.locator('#refresh-audio').click();await page.waitForTimeout(500);option=await page.locator('#audio-source').evaluate(s=>[...s.options].find(o=>/ffplay|Interviewer - mock call/i.test(o.text))?.value??'');}
 if(!option)throw new Error('ffplay never appeared as an audio source');
 await page.locator('#audio-source').selectOption(option);await page.locator('#audio-consent').check();await page.locator('#start-audio').click();log('capture started',{option});
 await tab('session');const auto=page.locator('#auto');if(!(await auto.isChecked()))await auto.check();
 const drawer=page.locator('#conversation-details');if(!(await drawer.evaluate(d=>d.open)))await drawer.locator('summary').click();
 await caption('Listening · answers come after each speech pause, nothing is typed');
 // Watch until the video ends, logging transcript lines and answer cards as they change.
 const seen=new Map();let lastTranscript='';const ended=new Promise(r=>player.on('exit',r));
 const deadline=Date.now()+170000;
 let endedAt=0;ended.then(()=>{endedAt=Date.now();});
 while(Date.now()<deadline&&!(endedAt&&Date.now()-endedAt>20000)){
  const snap=await page.evaluate(()=>({transcript:document.querySelector('#transcript')?.innerText??'',meter:document.querySelector('#audio-meter')?.value??0,cards:[...document.querySelectorAll('.answer-card')].map(c=>({state:c.dataset.state,q:c.querySelector('.answer-question,.question')?.innerText??'',text:c.innerText}))}));
  if(snap.transcript!==lastTranscript){lastTranscript=snap.transcript;log('transcript',{tail:snap.transcript.split('\n').filter(Boolean).slice(-2).join(' | ')});}
  for(const c of snap.cards){const k=c.text.split('\n').slice(0,8).join(' ').slice(0,160);const id=(c.text.match(/Question\s*\n\s*(.+)/)||[])[1]??k;const prev=seen.get(id);
   if(!prev){seen.set(id,{question:id,first:at(),state:c.state,updated:Date.now(),text:c.text});log('answer started',{question:id.slice(0,90)});}
   else if(prev.state!==c.state||prev.text!==c.text){if(prev.state!==c.state)log('answer '+c.state,{question:id.slice(0,90)});Object.assign(prev,{state:c.state,text:c.text,updated:Date.now(),...(c.state==='complete'&&!prev.completed?{completed:at()}:{})});}}
  await page.waitForTimeout(400);
 }
 report.transcript=lastTranscript.split('\n').filter(Boolean);report.answers=[...seen.values()].map(a=>({...a,updated:undefined}));
 await page.locator('#transcript').scrollIntoViewIfNeeded().catch(()=>{});await page.screenshot({path:join(out,'final.png')});
 await caption('');await tab('controls');await page.locator('#stop-audio').click().catch(()=>{});
}catch(e){report.errors.push(String(e));console.log('ERROR',String(e));await page.screenshot({path:join(out,'error.png')}).catch(()=>{});}
finally{player?.kill();await cdp.send('Page.stopScreencast').catch(()=>{});await app.close();
 let list='';for(let i=0;i<frames.length;i++){const name=`f${String(i).padStart(5,'0')}.jpg`;await writeFile(join(out,'frames',name),Buffer.from(frames[i].data,'base64'));const d=i+1<frames.length?Math.min(120,Math.max(.03,frames[i+1].t-frames[i].t)):2;list+=`file '${name}'\nduration ${d.toFixed(3)}\n`;}
 if(frames.length)list+=`file 'f${String(frames.length-1).padStart(5,'0')}.jpg'\n`;await writeFile(join(out,'frames','list.txt'),list);
 report.firstFrameEpoch=frames[0]?.t;report.totalSeconds=at();
 await writeFile(join(out,'report.json'),JSON.stringify(report,null,1).split(key).join('[key]'));
 await rm(profile,{recursive:true,force:true});console.log('ERRORS',JSON.stringify(report.errors),'FRAMES',frames.length);}
