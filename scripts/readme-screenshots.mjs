// Captures the README configuration screenshots from the real UI (no account, no recording).
// Usage (after `npm run build`): node scripts/readme-screenshots.mjs  -> docs/images/readme/*.png
import {_electron as electron} from 'playwright';
import {resolve,join} from 'node:path';
import {mkdir,rm,writeFile} from 'node:fs/promises';
const out=resolve('docs/images/readme');await mkdir(out,{recursive:true});
const profileName='readme-shots';const profile=resolve('test-user-data',profileName);
await rm(profile,{recursive:true,force:true});await mkdir(profile,{recursive:true});
await writeFile(join(profile,'ui-preferences.json'),JSON.stringify({compact:false,topmost:false,opacity:1,transparent:false,textSize:15,bounds:{x:600,y:20,width:1100,height:900}}));
const app=await electron.launch({executablePath:resolve('node_modules/electron/dist/electron.exe'),args:['.','--smoke',`--smoke-profile=${profileName}`],cwd:process.cwd(),timeout:30000});
const page=await app.firstWindow();const errors=[];page.on('pageerror',e=>errors.push(String(e)));const shots=[];
const tab=async name=>{await page.locator(`[data-tab="${name}"]`).click();await page.waitForTimeout(600);};
const section=async(title,file)=>{const s=page.locator('section,div.settings-card,div.card').filter({has:page.locator(`h2:text-is("${title}")`)}).last();await s.evaluate(e=>e.scrollIntoView({block:'start'}));await page.waitForTimeout(400);const box=await s.boundingBox();const limit=await page.evaluate(()=>window.document.querySelector('footer')?.getBoundingClientRect().top??window.innerHeight);const top=Math.max(0,box.y-8);await page.screenshot({path:join(out,file),clip:{x:Math.max(0,box.x-8),y:top,width:box.width+16,height:Math.min(box.y+box.height+8,limit)-top}});shots.push(file);};
try{
 await page.waitForSelector('h1');await page.waitForTimeout(1200);
 await tab('session');await page.screenshot({path:join(out,'session.png')});shots.push('session.png');
 await tab('accounts');await section('Other providers','accounts.png');
 await tab('prep');
 await page.locator('#company').fill('Northwind Logistics');await page.locator('#role').fill('Senior Backend Engineer');
 await page.locator('#job-description').fill('Own high-throughput order and shipment APIs (Go/Python, Postgres, Kafka). Lead incident response and mentor engineers.');
 await page.locator('#resume').fill('Alex Chen, 7 years backend. Moved checkout to an event-driven Kafka pipeline, p99 420 ms -> 180 ms.');
 await section('Candidate context','prep.png');
 await tab('controls');
 for(const [title,file] of [['Languages and speech presets','speech.png'],['Realtime timing','timing.png'],['Usage guardrails','guardrails.png']])await section(title,file).catch(e=>errors.push(title+': '+String(e).slice(0,120)));
 await page.locator('#appearance').click();await page.waitForTimeout(600);await page.locator('#overlay-settings').screenshot({path:join(out,'appearance.png')});shots.push('appearance.png');
}catch(e){errors.push(String(e));}
finally{await app.close();await rm(profile,{recursive:true,force:true});console.log('SHOTS',shots.join(','),'ERRORS',JSON.stringify(errors));}
