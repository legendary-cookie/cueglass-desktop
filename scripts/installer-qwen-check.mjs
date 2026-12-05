// One-off check: silent-install the isolated validation installer, verify bundled files, launch with Qwen, uninstall.
import {_electron as electron} from 'playwright';
import {resolve,join} from 'node:path';
import {readFile,rm,mkdir,writeFile,readdir} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const target=resolve('.publish/installer-qwen-check');const setup=resolve('release/'+JSON.parse(await readFile('package.json','utf8')).version+'/Cueglass-Installer-Validation.exe');
const run=(file,args)=>{try{execFileSync(file,args,{windowsHide:true,windowsVerbatimArguments:true,stdio:'ignore',timeout:600000});return 0;}catch(e){if(typeof e.status==='number')return e.status;throw e;}};
const findings={checks:[]};const ok=(c,m)=>{if(!c)throw Error(m);findings.checks.push(m);};
await rm(target,{recursive:true,force:true});
let t=Date.now();ok(run(setup,['/S','/D='+target])===0,'silent install exit 0');findings.installSeconds=+((Date.now()-t)/1000).toFixed(1);
const qwen=join(target,'resources','bundled','qwen');const catalog=JSON.parse(await readFile('src/speech-catalog.json','utf8'));
for(const m of catalog.filter(m=>['qwen3-asr-0.6b-q4_k','tiny-q5_1','base-q5_1','small-q5_1'].includes(m.id))){const bytes=await readFile(join(target,'resources','bundled',m.engine==='qwen3'?'qwen':'whisper',m.file));ok(bytes.length===m.bytes&&createHash('sha256').update(bytes).digest('hex')===m.sha256,'installed model hash ok: '+m.id);}
for(const f of ['crispasr.exe','openblas.dll','manifest.json','LICENSE-CrispASR.txt','LICENSE-Qwen3-ASR.txt'])ok(existsSync(join(qwen,f)),'installed: qwen/'+f);
const ortDir=join(qwen,'..','..','app.asar.unpacked','node_modules','onnxruntime-node','bin','napi-v6','win32','x64');
for(const f of ['msvcp140.dll','msvcp140_1.dll','msvcp140_atomic_wait.dll','vcruntime140.dll','vcruntime140_1.dll','vcomp140.dll']){ok(existsSync(join(qwen,f)),'VC++ runtime next to crispasr: '+f);ok(existsSync(join(ortDir,f)),'VC++ runtime next to onnxruntime: '+f);}
for(const f of ['det.onnx','rec.onnx','dict.txt'])ok(existsSync(join(qwen,'..','ocr',f)),'installed: ocr/'+f);
ok(!existsSync(join(qwen,'_downloads')),'no staging folder shipped');
const lic=await readdir(join(target,'documentation','licenses'));for(const f of ['LICENSE-opencc-js.txt','LICENSE-CrispASR.txt','LICENSE-Qwen3-ASR.txt','LICENSE-onnxruntime.txt','LICENSE-PP-OCRv6.txt'])ok(lic.includes(f),'license shipped: '+f);
findings.installedBytes=Number(execFileSync('powershell.exe',['-NoProfile','-Command',`(Get-ChildItem -LiteralPath '${target}' -Recurse -File | Measure-Object Length -Sum).Sum`]).toString().trim());
const profile='installer-qwen-check';const userData=resolve('test-user-data',profile);await rm(userData,{recursive:true,force:true});await mkdir(userData,{recursive:true});
const app=await electron.launch({executablePath:join(target,'Cueglass.exe'),args:['--smoke',`--smoke-profile=${profile}`],timeout:60000});
try{const page=await app.firstWindow();await page.waitForSelector('h1');
 const status=await page.evaluate(()=>window.cue.status());findings.speechReady=status.whisper;
 const selected=await page.evaluate(async()=>(await window.cue.speechModels()).filter(m=>m.selected).map(m=>m.id));findings.selected=selected;
 ok(status.whisper===true,'speech engine ready on clean profile');ok(selected.includes('qwen3-asr-0.6b-q4_k'),'Qwen selected by default');
}finally{await app.close();}
await rm(userData,{recursive:true,force:true});
ok(run(join(target,'Uninstall Cueglass.exe'),['/S','_?='+target])===0,'silent uninstall exit 0');
await rm(target,{recursive:true,force:true});
await writeFile('evidence/installer-qwen-check.json',JSON.stringify(findings,null,1));console.log(JSON.stringify(findings,null,1));
