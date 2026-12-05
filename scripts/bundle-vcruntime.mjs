// Copies the Microsoft Visual C++ 2015-2022 x64 runtime DLLs that onnxruntime.dll (screen text) and crispasr.exe (Qwen speech)
// need into bundled/vcruntime, for app-local deployment. Source: the official redist folder of an installed Visual Studio or
// Build Tools (VC\Redist\MSVC\<version>\x64\Microsoft.VC14x.CRT and .OpenMP), which Microsoft lists as distributable code.
// Usage: node scripts/bundle-vcruntime.mjs [--from <redist version folder>]
import {copyFileSync,existsSync,mkdirSync,readdirSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';

export const runtimeDlls=['msvcp140.dll','msvcp140_1.dll','msvcp140_atomic_wait.dll','vcruntime140.dll','vcruntime140_1.dll','vcomp140.dll'];
const minimum=[14,40];
const version=name=>name.split('.').map(Number);
const newer=(a,b)=>{for(let i=0;i<Math.max(a.length,b.length);i++){if((a[i]??0)!==(b[i]??0))return (a[i]??0)>(b[i]??0);}return false;};

function redistFolder(){
 const flag=process.argv.indexOf('--from');if(flag>0)return process.argv[flag+1];
 const roots=['C:/Program Files/Microsoft Visual Studio','C:/Program Files (x86)/Microsoft Visual Studio'].filter(existsSync);
 const found=[];
 for(const root of roots)for(const release of readdirSync(root))for(const edition of existsSync(join(root,release))?readdirSync(join(root,release)):[]){
  const msvc=join(root,release,edition,'VC','Redist','MSVC');if(!existsSync(msvc))continue;
  for(const v of readdirSync(msvc))if(/^\d+\.\d+\.\d+$/.test(v)&&existsSync(join(msvc,v,'x64')))found.push(join(msvc,v));
 }
 const best=found.sort((a,b)=>newer(version(a.split(/[\\/]/).pop()),version(b.split(/[\\/]/).pop()))?-1:1)[0];
 if(!best)throw new Error('No Visual Studio or Build Tools VC++ redist folder found. Install "MSVC build tools" or pass --from <...\\VC\\Redist\\MSVC\\14.x.y>.');
 return best;
}

const source=redistFolder(),v=source.split(/[\\/]/).pop();
if(!newer(version(v),minimum)&&v!==minimum.join('.'))throw new Error(`VC++ redist ${v} is older than ${minimum.join('.')}.`);
const x64=join(source,'x64'),dirs=readdirSync(x64).filter(d=>/^Microsoft\.VC14\d\.(CRT|OpenMP)$/.test(d));
const out='bundled/vcruntime';rmSync(out,{recursive:true,force:true});mkdirSync(out,{recursive:true});
const files=runtimeDlls.map(name=>{
 const dir=dirs.find(d=>existsSync(join(x64,d,name)));if(!dir)throw new Error(`${name} is missing from ${x64}.`);
 copyFileSync(join(x64,dir,name),join(out,name));
 const fileVersion=execFileSync('powershell.exe',['-NoProfile','-Command',`(Get-Item -LiteralPath '${join(out,name).replace(/'/g,"''")}').VersionInfo.FileVersion`],{encoding:'utf8'}).trim();
 const data=readFileSync(join(out,name));return {file:name,from:`${dir}`,fileVersion,bytes:data.length,sha256:createHash('sha256').update(data).digest('hex')};
});
writeFileSync(join(out,'manifest.json'),JSON.stringify({runtime:'Microsoft Visual C++ 2015-2022 Redistributable (x64), app-local',redistVersion:v,files,
 terms:'Distributable Code under the Visual Studio license terms; see https://aka.ms/vs/18/redistribution'},null,2)+'\n');
console.log(`Bundled ${files.length} VC++ runtime DLLs from redist ${v} into ${out}.`);
