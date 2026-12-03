import {afterAll,afterEach,beforeAll,expect,it,vi} from 'vitest';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {resolveSelection} from '../src/capabilities';
import type {Status} from '../src/shared';

const electron=vi.hoisted(()=>({
 handlers:new Map<string,(event:unknown,...args:any[])=>Promise<unknown>>(),
 webContents:{mainFrame:{},isDestroyed:()=>false,on:vi.fn(),send:vi.fn(),setWindowOpenHandler:vi.fn()},
 loadFile:vi.fn(),userData:'',
}));
vi.mock('electron',()=>({
 app:{requestSingleInstanceLock:()=>true,whenReady:async()=>{},getPath:()=>electron.userData,getVersion:()=>'',on:vi.fn(),quit:vi.fn(),isPackaged:false},
 BrowserWindow:class {
  webContents=electron.webContents;
  on=vi.fn();setMenuBarVisibility=vi.fn();setSkipTaskbar=vi.fn();setContentProtection=vi.fn();
  isContentProtected=()=>false;isDestroyed=()=>false;show=vi.fn();loadFile=electron.loadFile;
 },
 ipcMain:{handle:(name:string,handler:(event:unknown,...args:any[])=>Promise<unknown>)=>electron.handlers.set(name,handler)},
 globalShortcut:{register:()=>true},screen:{getAllDisplays:()=>[{workArea:{x:0,y:0,width:1920,height:1080}}],on:vi.fn()},
 session:{defaultSession:{setPermissionRequestHandler:vi.fn(),setPermissionCheckHandler:vi.fn(),setDisplayMediaRequestHandler:vi.fn()}},
 Tray:class {setToolTip=vi.fn();setContextMenu=vi.fn();on=vi.fn();},Menu:{buildFromTemplate:vi.fn()},nativeImage:{createFromBitmap:vi.fn()},
 safeStorage:{isEncryptionAvailable:()=>true,encryptString:(value:string)=>Buffer.from(value)},
 dialog:{showErrorBox:vi.fn()},
}));

const invoke=(name:string,...args:unknown[])=>electron.handlers.get(name)!({sender:electron.webContents,senderFrame:electron.webContents.mainFrame},...args);
beforeAll(async()=>{
 electron.userData=mkdtempSync(join(tmpdir(),'cueglass-provider-ipc-'));
 await import('../src/main');
 expect(electron.loadFile).toHaveBeenCalled();
});
afterEach(()=>vi.unstubAllGlobals());
afterAll(()=>rmSync(electron.userData,{recursive:true,force:true}));

it('uses suggestions before discovery and preserves a discovered selection after HTTP and network failures',async()=>{
 const fetcher=vi.fn().mockResolvedValueOnce(new Response('',{status:503})).mockResolvedValueOnce(Response.json({data:[{id:'account-only-model'}]})).mockResolvedValueOnce(new Response('',{status:503})).mockRejectedValueOnce(new Error('offline'));
 vi.stubGlobal('fetch',fetcher);
 const models=async()=>((await invoke('status')) as Status).providers.find(p=>p.id==='deepseek')!.models;
 await invoke('save-key','deepseek','fixture-key');
 expect(await models()).toEqual(expect.arrayContaining([expect.objectContaining({id:'deepseek-flash',name:'deepseek-flash · suggested'})]));
 await invoke('refresh-models','deepseek');
 const selection={provider:'deepseek',model:'account-only-model'} as const;
 await invoke('save-selection',selection);
 for(let i=0;i<2;i++){
  await invoke('refresh-models','deepseek');
  expect(resolveSelection(selection,await models())).toMatchObject(selection);
 }
});

it('uses a saved exact custom model for the 404 probe and asks for one before reserving budget',async()=>{
 const fetcher=vi.fn(async(url:string)=>url.endsWith('/models')?new Response('',{status:404}):Response.json({}));
 vi.stubGlobal('fetch',fetcher);
 await invoke('set-custom-endpoint',{baseUrl:'https://probe.example/v1',name:'Probe'});
 const consent={shareText:true,allowPaid:true,maxRequests:1};
 expect(await invoke('test-provider','custom',consent)).toMatchObject({ok:false,message:expect.stringContaining('exact model ID')});
 expect(fetcher.mock.calls.map(([url])=>url)).toEqual(['https://probe.example/v1/models','https://probe.example/v1/models']);
 await invoke('add-model','custom','vendor/exact-model');
 expect(await invoke('test-provider','custom',consent)).toMatchObject({ok:true});
 expect(fetcher).toHaveBeenLastCalledWith('https://probe.example/v1/chat/completions',expect.objectContaining({body:expect.stringContaining('"model":"vendor/exact-model"')}));
 await invoke('delete-key','custom');
});

it('keeps a custom key on the same origin and clears it before discovery on a new origin',async()=>{
 const fetcher=vi.fn(async()=>Response.json({data:[{id:'fixture-model'}]}));
 vi.stubGlobal('fetch',fetcher);
 await invoke('set-custom-endpoint',{baseUrl:'https://first.example/v1',name:'First',key:'first-service-key'});
 await invoke('set-custom-endpoint',{baseUrl:'https://first.example:443/v2',name:'Same origin'});
 expect(fetcher).toHaveBeenLastCalledWith('https://first.example/v2/models',expect.objectContaining({headers:expect.objectContaining({Authorization:'Bearer first-service-key'})}));
 await invoke('set-custom-endpoint',{baseUrl:'https://second.example/v1',name:'Second'});
 expect(fetcher).toHaveBeenLastCalledWith('https://second.example/v1/models',expect.objectContaining({headers:{'Content-Type':'application/json'}}));
 await invoke('set-custom-endpoint',{baseUrl:'https://third.example/v1',name:'Third',key:'third-service-key'});
 expect(fetcher).toHaveBeenLastCalledWith('https://third.example/v1/models',expect.objectContaining({headers:expect.objectContaining({Authorization:'Bearer third-service-key'})}));
});
