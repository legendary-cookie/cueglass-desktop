// electron-builder afterPack hook: puts the app-local VC++ runtime next to the ONNX Runtime binding.
// Node loads native modules with LOAD_WITH_ALTERED_SEARCH_PATH, so onnxruntime.dll looks for msvcp140.dll and friends in the
// binding's own folder (then System32), not next to Cueglass.exe. crispasr.exe gets its copy through extraResources.
import {copyFileSync,existsSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
export default async function afterPack({appOutDir}){
 const source='bundled/vcruntime',manifest=JSON.parse(readFileSync(join(source,'manifest.json'),'utf8'));
 const target=join(appOutDir,'resources','app.asar.unpacked','node_modules','onnxruntime-node','bin','napi-v6','win32','x64');
 if(!existsSync(join(target,'onnxruntime.dll')))throw new Error('afterPack: unpacked onnxruntime.dll not found in '+target);
 for(const {file} of manifest.files)copyFileSync(join(source,file),join(target,file));
};
