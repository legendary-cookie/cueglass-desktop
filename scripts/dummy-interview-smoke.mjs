// Live dummy interview: DS_KEY=<deepseek key> node scripts/dummy-interview-smoke.mjs  (after npm run build). Writes evidence/interview/ (report, screenshots, screencast frames).
// Dummy interview driven through the real UI, recorded to video. Key comes from DS_KEY only.
import {_electron as electron} from 'playwright';
import {resolve,join} from 'node:path';
import {mkdir,rm,writeFile} from 'node:fs/promises';
const key=process.env.DS_KEY;if(!key)throw new Error('DS_KEY missing');
const out=resolve('evidence/interview');await rm(out,{recursive:true,force:true});await mkdir(join(out,'video'),{recursive:true});
const profileName='dummy-interview';const profile=resolve('test-user-data',profileName);
await rm(profile,{recursive:true,force:true});await mkdir(profile,{recursive:true});
await writeFile(join(profile,'ui-preferences.json'),JSON.stringify({compact:false,topmost:false,opacity:1,transparent:false,textSize:15,bounds:{x:40,y:30,width:1000,height:800}}));
const app=await electron.launch({executablePath:resolve('node_modules/electron/dist/electron.exe'),args:['.','--smoke',`--smoke-profile=${profileName}`],cwd:process.cwd(),timeout:30000});
const report={steps:[],answers:[],errors:[]};const t0=Date.now();
const page=await app.firstWindow();await page.waitForTimeout(800);const title=await page.title();
const frames=[];const cdp=await page.context().newCDPSession(page);cdp.on('Page.screencastFrame',async f=>{frames.push({data:f.data,t:f.metadata.timestamp});await cdp.send('Page.screencastFrameAck',{sessionId:f.sessionId}).catch(()=>{});});await cdp.send('Page.startScreencast',{format:'jpeg',quality:85,everyNthFrame:1});
const caption=async(text)=>{await page.evaluate(t=>{let c=document.getElementById('demo-caption');if(!c){c=document.createElement('div');c.id='demo-caption';c.style.cssText='position:fixed;left:50%;bottom:44px;transform:translateX(-50%);z-index:99999;background:rgba(20,28,45,.92);color:#fff;font:600 17px Segoe UI;padding:10px 18px;border-radius:10px;max-width:90%;text-align:center;pointer-events:none;box-shadow:0 6px 20px rgba(0,0,0,.25)';document.body.append(c);}c.textContent=t;},text);await page.waitForTimeout(1400);};
const step=(name,data={})=>{report.steps.push({name,at:Math.round((Date.now()-t0)/1000),...data});console.log('STEP',name,JSON.stringify(data));};
const tab=name=>page.locator(`[data-tab="${name}"]`).click();
const shot=name=>page.screenshot({path:join(out,name+'.png')});
async function ask(label,question,{lang}={}){
 await caption(label);await tab('session');
 if(lang){await tab('controls');await page.locator('#answer-language').selectOption(lang);await page.waitForTimeout(400);await tab('session');}
 const drawer=page.locator('#conversation-details');if(!(await drawer.evaluate(d=>d.open)))await drawer.locator('summary').click();
 await page.locator('#speaker').selectOption('Interviewer');await page.locator('#utterance').fill('');await page.locator('#utterance').pressSequentially(question,{delay:8});
 await page.getByRole('button',{name:'Add to conversation'}).click();
 const before=await page.locator('.answer-card').count();const start=Date.now();
 await page.locator('#assist').click();
 const allow=page.locator('.consent-allow');if(await allow.isVisible({timeout:1500}).catch(()=>false)){await caption('First answer · one click allows this session’s text and billed requests');await allow.click();}
 await page.waitForFunction(q=>{const c=[...document.querySelectorAll('.answer-card')].pop();return c&&c.innerText.includes(q)&&['complete','failed','canceled'].includes(c.dataset.state);},question,{timeout:120000}).catch(e=>report.errors.push('timeout: '+label));
 const card=page.locator('.answer-card').last();await card.scrollIntoViewIfNeeded();
 const data=await card.evaluate(c=>({state:c.dataset.state,text:c.innerText}));
 const answer={label,question,lang:lang??'auto',state:data.state,seconds:+((Date.now()-start)/1000).toFixed(1),text:data.text};report.answers.push(answer);const heap=await page.evaluate(()=>Math.round(performance.memory.usedJSHeapSize/1e6));const nodes=await page.evaluate(()=>document.getElementsByTagName('*').length);step('answer '+label,{state:data.state,seconds:answer.seconds,heap,nodes});
 await page.waitForTimeout(2500);await shot('answer-'+report.answers.length);
}
try{
 await page.waitForTimeout(1800);await caption('Cueglass · dummy interview with DeepSeek');await shot('00-start');
 // 1. Connect
 await caption('Step 1 · Accounts → paste your DeepSeek key → Save → Test');await tab('accounts');
 const keyField=page.getByLabel('DeepSeek API key');await keyField.scrollIntoViewIfNeeded();
 if(await keyField.getAttribute('type')!=='password')throw new Error('Key field is not masked; refusing to type the key on video.');
 await keyField.fill(key);const card=keyField.locator("xpath=ancestor::*[.//*[contains(@class,'provider-avatar')]][1]");
 await card.getByRole('button',{name:'Save'}).click();await page.waitForTimeout(1500);
 const testButton=card.getByRole('button',{name:/^Test/});await testButton.click();await page.waitForTimeout(3000);
 step('connect',{card:(await card.innerText()).replace(/\s+/g,' ').slice(0,200)});await shot('01-connected');
 // 2. Prep
 await caption('Step 2 · Prep → company, role, job description, resume');await tab('prep');
 await page.locator('#company').fill('Northwind Logistics');await page.locator('#role').fill('Senior Backend Engineer');
 await page.locator('#job-description').fill('Own high-throughput order and shipment APIs (Go/Python, Postgres, Kafka). Lead incident response, mentor 3-4 engineers, improve p99 latency and reliability. Nice to have: rate limiting, event-driven design.');
 await page.locator('#resume').fill('Alex Chen, 7 years backend. Acme Retail (2021-now): led migration of checkout service to event-driven Kafka pipeline, cut p99 latency 420ms -> 180ms; ran on-call rotation; resolved a dispute between payments and checkout teams over retry semantics by writing a shared idempotency RFC adopted by both. StartupX (2018-2021): built Postgres-backed inventory API in Python, 3x throughput via batching and read replicas. Mentored 4 junior engineers.');
 await page.waitForTimeout(1200);step('prep');await shot('02-prep');
 // 3. Consent + model
 await caption('Step 3 · Session → choose DeepSeek · deepseek-flash · Fast');await tab('session');
 await page.getByLabel('Provider for answer 1').selectOption('deepseek');await page.waitForTimeout(1500);
 const models=await page.getByLabel('Model for answer 1').evaluate(s=>[...s.options].map(o=>o.value));step('models',{models});
 await page.getByLabel('Model for answer 1').selectOption('deepseek-flash');await page.waitForTimeout(500);
 const modes=await page.getByLabel('Generation mode for answer 1').evaluate(s=>[...s.options].map(o=>o.value));step('modes',{modes});
 if(modes.includes('fast'))await page.getByLabel('Generation mode for answer 1').selectOption('fast');
await shot('03-ready');
 // 4. Interview
 await ask('Q1 · Behavioural (STAR from resume)','Tell me about a time you had a conflict with another team. How did you resolve it?');
 await ask('Q2 · System design','How would you design a rate limiter for our public order API?');
 await ask('Q3 · Coding','Write a function to detect a cycle in a linked list. What is the complexity?');
 await ask('Q4 · Answer in Chinese (answer language = 中文)','Why do you want to join Northwind Logistics?',{lang:'zh'});
 await ask('Q5 · Mandarin question, auto language','你最大的缺点是什么？',{lang:'auto'});
 await caption('Done · 5 questions answered from your resume and job description');await page.waitForTimeout(2000);
}catch(e){report.errors.push(String(e));console.log('ERROR',String(e));await shot('error').catch(()=>{});}
finally{await cdp.send('Page.stopScreencast').catch(()=>{});await app.close();
 const dir=join(out,'video','frames');await mkdir(dir,{recursive:true});let list='';
 for(let i=0;i<frames.length;i++){const name=`f${String(i).padStart(5,'0')}.jpg`;await writeFile(join(dir,name),Buffer.from(frames[i].data,'base64'));const dur=i+1<frames.length?Math.min(5,Math.max(.03,frames[i+1].t-frames[i].t)):2;list+=`file '${name}'
duration ${dur.toFixed(3)}
`;}
 if(frames.length)list+=`file 'f${String(frames.length-1).padStart(5,'0')}.jpg'
`;await writeFile(join(dir,'list.txt'),list);console.log('FRAMES',frames.length);
 report.totalSeconds=Math.round((Date.now()-t0)/1000);
 const redact=s=>s.split(key).join('[key]');await writeFile(join(out,'report.json'),redact(JSON.stringify(report,null,1)));console.log('ERRORS',JSON.stringify(report.errors));}
