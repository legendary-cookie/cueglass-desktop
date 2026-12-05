import {createHash} from 'node:crypto';
import {existsSync} from 'node:fs';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';

const args=process.argv.slice(2);
if(args.length&&(args.length!==2||args[0]!=='--from'||!args[1]))throw new Error('Usage: node scripts/bundle-ocr.mjs [--from <dir>]');
const from=args[1],dir='bundled/ocr',license='Apache-2.0';
const models=[
 {file:'det.onnx',name:'PP-OCRv6_small_det',repo:'PaddlePaddle/PP-OCRv6_small_det_onnx',revision:'28fe5895c24fd108c19eb3e8479f4ab385fbfc62',bytes:9880512,sha256:'d73e0058b7a8086bbd57f3d10b8bcd4ff95363f67e06e2762b5e814fe9c9410e'},
 {file:'rec.onnx',name:'PP-OCRv6_small_rec',repo:'PaddlePaddle/PP-OCRv6_small_rec_onnx',revision:'b8f84f0b80c529de40b4fbb3544b84fa7233a513',bytes:21159378,sha256:'5435fd747c9e0efe15a96d0b378d5bd157e9492ed8fd80edf08f30d02fa24634'}
];
async function source(model,ext){
 if(from)return readFile(join(from,model.name.toLowerCase().replace('-', '')+'.'+ext));
 const url=`https://huggingface.co/${model.repo}/resolve/${model.revision}/inference.${ext}`;
 const response=await fetch(url);if(!response.ok)throw new Error(`Could not download ${url} (HTTP ${response.status}).`);
 return Buffer.from(await response.arrayBuffer());
}
const inputs=await Promise.all(models.map(async model=>{
 const [onnx,config]=await Promise.all([source(model,'onnx'),source(model,'yml')]);
 if(onnx.length!==model.bytes||createHash('sha256').update(onnx).digest('hex')!==model.sha256)throw new Error('Model verification failed: '+model.name);
 return {onnx,config};
}));
const {load}=await import('js-yaml');
const dict=load(inputs[1].config.toString('utf8'))?.PostProcess?.character_dict;
if(!Array.isArray(dict)||dict.length!==18708||dict.some(entry=>typeof entry!=='string'||!entry||/[\r\n]/.test(entry)))throw new Error('Invalid PP-OCRv6 recognition dictionary.');
const licenseSource='bundled/qwen/LICENSE-Qwen3-ASR.txt';
const notice=existsSync(licenseSource)?await readFile(licenseSource):`PP-OCRv6_small models by PaddlePaddle are licensed under the Apache License, Version 2.0.
https://www.apache.org/licenses/LICENSE-2.0

${models.map(m=>`https://huggingface.co/${m.repo}/tree/${m.revision}`).join('\n')}
`;
await mkdir(dir,{recursive:true});
await Promise.all([
 ...models.map((model,i)=>writeFile(join(dir,model.file),inputs[i].onnx)),
 writeFile(join(dir,'dict.txt'),dict.join('\n')+'\n'),
 writeFile(join(dir,'LICENSE-PP-OCRv6.txt'),notice),
 writeFile(join(dir,'manifest.json'),JSON.stringify({models,dictEntries:dict.length,license},null,2)+'\n')
]);
console.log(`Bundled PP-OCRv6_small with ${dict.length} dictionary entries in ${dir}.`);
