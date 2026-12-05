const el=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
export class ScreenUI {
 private picker=el<HTMLSelectElement>('screen-source');private watch=el<HTMLInputElement>('watch-screen');
 private share=el<HTMLInputElement>('share-screen');private text=el<HTMLTextAreaElement>('screen-text');
 private button=el<HTMLButtonElement>('read-screen');private info=el('screen-info');
 private watching=el('screen-watching');private generation=0;private name='';
 // The one read the main process is working on; it stays set until that read settles, even after a 4 s answer timeout.
 private inflight?:{id:string;promise:ReturnType<typeof window.cue.readScreen>};
 private get reading():boolean {return Boolean(this.inflight);}
 constructor(private notify:(text:string)=>void) {
  const panel=el<HTMLDetailsElement>('screen-panel');panel.ontoggle=()=>{if(panel.open)void this.sources();};
  this.picker.onchange=()=>this.select();
  this.watch.onchange=()=>this.update();
  this.text.oninput=()=>{this.generation++;};
  this.button.onclick=()=>void this.read();
  el('clear-screen').onclick=()=>{this.generation++;this.text.value='';this.info.textContent='';};
 }
 private async sources():Promise<void> {
  try{
   const sources=await window.cue.captureSources(),id=this.picker.value,name=this.name;
   this.picker.replaceChildren(new Option('Select a window or screen',''));
   for(const source of sources){
    const option=new Option(`${source.kind==='window'?'Window':'Screen'}: ${source.name}`,source.id);
    option.dataset.name=source.name;this.picker.add(option);
   }
   if(id&&!sources.some(source=>source.id===id)){
    const unavailable=new Option(name+' (unavailable)',id);unavailable.dataset.name=name;this.picker.add(unavailable);
   }
   this.picker.value=id;this.name=this.picker.selectedOptions[0]?.dataset.name??'';
   if(!sources.length&&!id)this.info.textContent='No windows or screens are available.';
   this.update();
  }catch(error){this.info.textContent=this.errorMessage(error);}
 }
 private select():void {
  this.generation++;this.share.checked=false;this.text.value='';this.info.textContent='';
  this.name=this.picker.selectedOptions[0]?.dataset.name??'';
  if(!this.picker.value)this.watch.checked=false;
  this.update();
 }
 private update():void {
  this.watch.disabled=!this.picker.value;this.share.disabled=!this.picker.value;
  this.button.disabled=!this.picker.value||this.reading;
  this.watching.hidden=!this.watch.checked;this.watching.textContent=this.watch.checked?'Watching: '+this.name:'';
 }
 private errorMessage(error:unknown):string {
  return error instanceof Error?error.message.replace(/^Error invoking remote method '[^']+': Error: /,''):'Screen text could not be read.';
 }
 private async read(watching=false):Promise<void> {
  const id=this.picker.value,generation=this.generation;
  if(!id)return;
  const current=()=>generation===this.generation&&(!watching||(this.watch.checked&&this.share.checked));
  let timer:ReturnType<typeof setTimeout>|undefined;
  try{
   // A watch read for the same window joins the read already running instead of failing.
   if(this.inflight&&!(watching&&this.inflight.id===id))throw new Error('A screen text read is already in progress.');
   const read=this.start(id);this.update();this.info.textContent='Reading screen text…';
   try{
    const result=watching?await Promise.race([read,new Promise<never>((_,reject)=>{timer=setTimeout(()=>reject(new Error('Screen text read timed out after 4 seconds.')),4000);})]):await read;
    if(!current())return;
    this.name=result.name;this.text.value=result.text;
    const lines=result.text?result.text.split('\n').length:0;
    const time=new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
    this.info.textContent=`Read ${lines} lines in ${result.ms} ms at ${time}`;
   }finally{
    clearTimeout(timer);
    if(!current()&&this.info.textContent==='Reading screen text…')this.info.textContent='';
    this.update();
   }
  }catch(error){
   if(!current())return;
   const message=this.errorMessage(error);
   this.info.textContent=message;
   if(watching)this.notify(message+' Continuing with the available screen text.');
  }
 }
 private start(id:string):ReturnType<typeof window.cue.readScreen> {
  if(this.inflight)return this.inflight.promise;
  const promise=window.cue.readScreen(id);this.inflight={id,promise};
  promise.catch(()=>{}).finally(()=>{if(this.inflight?.promise===promise){this.inflight=undefined;this.update();}});
  return promise;
 }
 async forAnswer():Promise<{screenText:string;shareScreen:true}|undefined> {
  if(!this.share.checked)return;
  if(this.watch.checked)await this.read(true);
  if(this.share.checked)return {screenText:this.text.value.trim(),shareScreen:true};
 }
}
