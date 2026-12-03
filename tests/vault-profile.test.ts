import {it,expect,vi} from 'vitest';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {safeStorage} from 'electron';
import {Vault} from '../src/vault';
vi.mock('electron',()=>({safeStorage:{isEncryptionAvailable:()=>true,encryptString:vi.fn((text:string)=>Buffer.from(text).reverse()),decryptString:vi.fn((bytes:Buffer)=>Buffer.from(bytes).reverse().toString())}}));
it('roundtrips regions, custom credentials and personal details through secure storage',()=>{const dir=mkdtempSync(join(tmpdir(),'cueglass-vault-'));try{const path=join(dir,'vault.bin'),vault=new Vault(path);vault.data.regions={glm:'International',kimi:'China',qwen:'China'};vault.data.custom={baseUrl:'http://127.0.0.1:11434/v1',name:'Local model'};vault.data.keys.custom='synthetic-secret';vault.data.profile={company:'Acme',role:'Engineer',jobDescription:'Build products',resume:'Synthetic resume',notes:'Old context'};vault.save();expect(safeStorage.encryptString).toHaveBeenCalled();expect(readFileSync(path).toString()).not.toContain('Synthetic resume');expect(new Vault(path).data).toEqual(vault.data);}finally{rmSync(dir,{recursive:true,force:true});}});
