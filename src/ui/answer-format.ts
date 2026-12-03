export type AnswerBlock={kind:'lead'|'paragraph'|'ordered'|'bullet'|'code';text:string;number?:number};
// Models sometimes run "1. … 2. …" together on one line; split only a run numbered 1,2,3… after a sentence break.
export function splitInlineList(line:string):string[]{
 const run:number[]=[];for(const m of line.matchAll(/(?<=^|[\s。.!?！？；;:：])(\d{1,2})[.)、](?=\s*[^\d\s])/g)){if(Number(m[1])===run.length+1)run.push(m.index);}
 if(run.length<2)return [line];const parts=[line.slice(0,run[0]),...run.map((at,i)=>line.slice(at,run[i+1]??line.length))];
 return parts.map(part=>part.trim().replace(/^(\d{1,2})[.)、]\s*/,'$1. ')).filter(Boolean);
}
export function answerBlocks(text:string):AnswerBlock[]{
 const blocks:AnswerBlock[]=[];let code:string[]|undefined;let fenceLength=0;
 for(const raw of text.split(/\r?\n/)){
  const fence=raw.trim().match(/^(`{3,})([^`]*)$/);
  if(code){if(fence&&fence[1].length>=fenceLength&&!fence[2]){blocks.push({kind:'code',text:code.join('\n')});code=undefined;}else code.push(raw);continue;}
  if(fence){fenceLength=fence[1].length;code=[];continue;}
  for(const part of splitInlineList(raw)){const line=part.trim();if(!line)continue;const ordered=line.match(/^(\d+)[.)]\s+(.+)$/),bullet=line.match(/^[-*•]\s+(.+)$/);const kind=!blocks.length?'lead':ordered?'ordered':bullet?'bullet':'paragraph';blocks.push({kind,text:ordered?.[2]??bullet?.[1]??line,...(ordered?{number:Number(ordered[1])}:{})});}
 }
 if(code)blocks.push({kind:'code',text:code.join('\n')});return blocks;
}
export function boldParts(text:string):{text:string;bold:boolean}[]{
 return text.split(/(\*\*[^*]+\*\*)/g).filter(Boolean).map(part=>({text:part.startsWith('**')&&part.endsWith('**')?part.slice(2,-2):part,bold:part.startsWith('**')&&part.endsWith('**')}));
}
export function renderAnswer(host:HTMLElement,text:string):void {
 const fragment=document.createDocumentFragment();let list:HTMLOListElement|HTMLUListElement|undefined;let listKind='';let previous=0;
 for(const block of answerBlocks(text)){
  if(block.kind==='code'){list=undefined;const pre=document.createElement('pre'),code=document.createElement('code');code.textContent=block.text;pre.append(code);fragment.append(pre);continue;}
  const isList=block.kind==='ordered'||block.kind==='bullet';let node:HTMLElement;
  if(isList){if(!list||listKind!==block.kind||block.kind==='ordered'&&block.number!==previous+1){list=document.createElement(block.kind==='ordered'?'ol':'ul');if(block.kind==='ordered')(list as HTMLOListElement).start=block.number??1;fragment.append(list);listKind=block.kind;}node=document.createElement('li');list.append(node);previous=block.number??0;}else{list=undefined;node=document.createElement('p');if(block.kind==='lead')node.className='answer-lead';fragment.append(node);}
  for(const part of boldParts(block.text)){const span=document.createElement(part.bold?'strong':'span');span.textContent=part.text;node.append(span);}
 }
 host.replaceChildren(fragment);
}
