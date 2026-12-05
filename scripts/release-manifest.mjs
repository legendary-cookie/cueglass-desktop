// Writes release-manifest.json, source-manifest.json and SHA256SUMS.txt for a staged release folder.
// Usage: node scripts/release-manifest.mjs <staged-release-dir> <source-commit>
// The staged folder holds the installer, Cueglass-source-<v>.zip, LICENSE-Cueglass.txt and the Electron/ffmpeg source archives.
import {readFileSync,readdirSync,statSync,writeFileSync,copyFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {createHash} from 'node:crypto';
const [dir,commit]=process.argv.slice(2);if(!dir||!/^[0-9a-f]{40}$/.test(commit??''))throw new Error('Usage: release-manifest.mjs <dir> <40-hex commit>');
const pkg=JSON.parse(readFileSync('package.json','utf8'));const version=pkg.version;
const sha=file=>createHash('sha256').update(readFileSync(file)).digest('hex');
const asset=name=>({name,bytes:statSync(join(dir,name)).size,sha256:sha(join(dir,name))});
const walk=d=>readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(join(d,e.name)):[join(d,e.name)]);
const payload=walk(resolve(`release/${version}/win-unpacked`));
const electron=JSON.parse(readFileSync('node_modules/electron/package.json','utf8')).version;
const ffmpeg=readdirSync(dir).find(n=>/^ffmpeg-[0-9a-f]{40}-source\.tar\.gz$/.test(n));const ffmpegRev=ffmpeg?.slice(7,47);
const bundled=['qwen3-asr-0.6b-q4_k','tiny-q5_1','base-q5_1','small-q5_1'];
const models=JSON.parse(readFileSync('src/speech-catalog.json','utf8')).filter(m=>bundled.includes(m.id));
const json=file=>JSON.parse(readFileSync(file,'utf8').replace(/^\uFEFF/,''));const crisp=json('bundled/qwen/manifest.json');const whisper=json('bundled/whisper/manifest.json');
const need=(v,what)=>{if(!v)throw new Error('Missing '+what);return v;};
const release={version,platform:'Windows x64',signed:false,installer:'per-user NSIS, zlib compression, no auto-launch',
 payloadFiles:payload.length,payloadBytes:payload.reduce((n,f)=>n+statSync(f).size,0),models,modelBytes:models.reduce((n,m)=>n+m.bytes,0),defaultModel:'qwen3-asr-0.6b-q4_k',
 runtime:{crispasr:need(crisp.runtimeVersion,'qwen runtimeVersion'),whisperCpp:need(whisper.runtimeVersion,'whisper runtimeVersion'),electron,jose:JSON.parse(readFileSync('node_modules/jose/package.json','utf8')).version,openccJs:JSON.parse(readFileSync('node_modules/opencc-js/package.json','utf8')).version},
 validation:`docs/VALIDATION.md (Release ${version} validation)`,
 assets:[asset(`Cueglass-Setup-${version}-x64.exe`),...(ffmpeg?[asset(ffmpeg)]:[]),asset(`electron-${electron}-source-and-patches.zip`)],
 sourceLocations:{...(ffmpegRev?{ffmpeg:`https://chromium.googlesource.com/chromium/third_party/ffmpeg/+/${ffmpegRev}/`}:{}),electron:`https://github.com/electron/electron/tree/v${electron}`,crispasr:`https://github.com/CrispStrobe/CrispASR/tree/v${crisp.runtimeVersion}`}};
writeFileSync(join(dir,'release-manifest.json'),JSON.stringify(release,null,2)+'\n');copyFileSync(join(dir,'release-manifest.json'),'docs/release-manifest.json');
const source={version,sourceTag:`v${version}`,sourceCommit:commit,sourceRepository:'https://github.com/legendary-cookie/cueglass-desktop',license:pkg.license??'MIT',copyright:'Copyright (c) 2026 legendary-cookie',
 snapshot:'git archive of the tagged commit; no user data, credentials or raw evidence. Third-party licenses remain separate.',assets:[asset(`Cueglass-source-${version}.zip`),asset('LICENSE-Cueglass.txt')]};
writeFileSync(join(dir,'source-manifest.json'),JSON.stringify(source,null,2)+'\n');
const sums=readdirSync(dir).filter(n=>n!=='SHA256SUMS.txt').sort().map(n=>`${sha(join(dir,n))}  ${n}`).join('\n')+'\n';writeFileSync(join(dir,'SHA256SUMS.txt'),sums);
console.log(sums);
