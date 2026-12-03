/* global document */
// Records the 1-minute "try it without an account" walkthrough through the real UI, with captions.
// Usage (after `npm run build`): node scripts/walkthrough-video.mjs
// No API key, no microphone: the answer comes from the offline practice template.
// Writes evidence/walkthrough/frames/ (screencast + list.txt for ffmpeg concat).
import {_electron as electron} from 'playwright';
import {resolve,join} from 'node:path';
import {mkdir,rm,writeFile} from 'node:fs/promises';
const out=resolve(process.env.OUT_DIR??'evidence/walkthrough');await rm(out,{recursive:true,force:true});await mkdir(join(out,'frames'),{recursive:true});
const profileName='walkthrough';const profile=resolve('test-user-data',profileName);
await rm(profile,{recursive:true,force:true});await mkdir(profile,{recursive:true});
await writeFile(join(profile,'ui-preferences.json'),JSON.stringify({compact:false,topmost:false,opacity:1,transparent:false,textSize:15,bounds:{x:700,y:30,width:1000,height:800}}));
const app=await electron.launch({executablePath:resolve('node_modules/electron/dist/electron.exe'),args:['.','--smoke',`--smoke-profile=${profileName}`],cwd:process.cwd(),timeout:30000});
const page=await app.firstWindow();const errors=[];page.on('pageerror',e=>errors.push(String(e)));
const frames=[];const cdp=await page.context().newCDPSession(page);cdp.on('Page.screencastFrame',async f=>{frames.push({data:f.data,t:f.metadata.timestamp});await cdp.send('Page.screencastFrameAck',{sessionId:f.sessionId}).catch(()=>{});});
const caption=async(text,hold=2600)=>{await page.evaluate(t=>{let c=document.getElementById('demo-caption');if(!c){c=document.createElement('div');c.id='demo-caption';c.style.cssText='position:fixed;left:50%;bottom:40px;transform:translateX(-50%);z-index:99999;background:rgba(20,28,45,.94);color:#fff;font:600 17px Segoe UI;padding:10px 18px;border-radius:10px;max-width:92%;text-align:center;pointer-events:none;box-shadow:0 6px 20px rgba(0,0,0,.25)';document.body.append(c);}c.textContent=t;c.hidden=!t;},text);if(hold)await page.waitForTimeout(hold);};
const tab=async name=>{await page.locator(`[data-tab="${name}"]`).click();await page.waitForTimeout(600);};
const show=async selector=>{await page.locator(selector).first().scrollIntoViewIfNeeded().catch(()=>{});await page.waitForTimeout(700);};
try{
 await page.waitForSelector('h1');await page.waitForTimeout(1200);await cdp.send('Page.startScreencast',{format:'jpeg',quality:82,everyNthFrame:1});
 await caption('Cueglass · try it in one minute, no account needed',3200);
 await caption('Recording is off. Nothing is sent anywhere until you choose to.',3000);
 await tab('session');await show('#first-run');await caption('Session · this checklist shows what is left to set up',3000);
 const drawer=page.locator('#conversation-details');if(!(await drawer.evaluate(d=>d.open)))await drawer.locator('summary').click();await page.waitForTimeout(800);
 await show('#sample');await caption('Open the conversation and add a sample interview question',0);await page.locator('#sample').click();await page.waitForTimeout(2400);
 await show('#assist');await caption('Press Answer now. Without an account you get an offline practice answer.',0);await page.locator('#assist').click();
 await page.locator('.answer-status').filter({hasText:'complete'}).first().waitFor({timeout:15000});await show('.answer-card');await page.waitForTimeout(1200);
 await caption('Each card shows the question, a direct answer and points. Copy puts it on the clipboard.',4200);
 await tab('controls');await show('#speech-language');await caption('Controls · pick your speech language, or Auto',3200);
 await show('#speech-presets');await caption('Speech runs on this computer. Best accuracy (Qwen3-ASR) is the default; Balanced or Fast for slower PCs.',4200);
 await tab('accounts');await caption('Accounts · when you are ready, connect an AI provider for real answers',3600);
 await tab('session');await caption('That is it · see the setup video for a full interview with live audio',3400);
}catch(e){errors.push(String(e));console.log('ERROR',String(e));}
finally{await cdp.send('Page.stopScreencast').catch(()=>{});await app.close();
 let list='';for(let i=0;i<frames.length;i++){const name=`f${String(i).padStart(5,'0')}.jpg`;await writeFile(join(out,'frames',name),Buffer.from(frames[i].data,'base64'));const d=i+1<frames.length?Math.min(120,Math.max(.03,frames[i+1].t-frames[i].t)):2;list+=`file '${name}'\nduration ${d.toFixed(3)}\n`;}
 if(frames.length)list+=`file 'f${String(frames.length-1).padStart(5,'0')}.jpg'\n`;await writeFile(join(out,'frames','list.txt'),list);
 await rm(profile,{recursive:true,force:true});console.log('ERRORS',JSON.stringify(errors),'FRAMES',frames.length);}
