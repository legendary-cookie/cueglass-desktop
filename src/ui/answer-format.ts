export type AnswerBlock={kind:'lead'|'paragraph'|'ordered'|'bullet';text:string;number?:number};
// Models sometimes run "1. … 2. …" together on one line; split only a run numbered 1,2,3… after a sentence break.
export function splitInlineList(line:string):string[]{
 const run:number[]=[];for(const m of line.matchAll(/(?<=^|[\s。.!?！？；;:：])(\d{1,2})[.)、](?=\s*[^\d\s])/g)){if(Number(m[1])===run.length+1)run.push(m.index);}
 if(run.length<2)return [line];const parts=[line.slice(0,run[0]),...run.map((at,i)=>line.slice(at,run[i+1]??line.length))];
 return parts.map(part=>part.trim().replace(/^(\d{1,2})[.)、]\s*/,'$1. ')).filter(Boolean);
}
export function answerBlocks(text:string):AnswerBlock[]{
 let first=true;return text.split(/\r?\n/).flatMap(splitInlineList).map(line=>line.trim()).filter(Boolean).map(line=>{const ordered=line.match(/^(\d+)[.)]\s+(.+)$/),bullet=line.match(/^[-*•]\s+(.+)$/);const kind=first?'lead':ordered?'ordered':bullet?'bullet':'paragraph';first=false;return {kind,text:ordered?.[2]??bullet?.[1]??line,...(ordered?{number:Number(ordered[1])}:{})};});
}
export function boldParts(text:string):{text:string;bold:boolean}[]{
 return text.split(/(\*\*[^*]+\*\*)/g).filter(Boolean).map(part=>({text:part.startsWith('**')&&part.endsWith('**')?part.slice(2,-2):part,bold:part.startsWith('**')&&part.endsWith('**')}));
}
export function renderAnswer(host:HTMLElement,text:string):void {
 const fragment=document.createDocumentFragment();let list:HTMLOListElement|HTMLUListElement|undefined;let listKind='';let previous=0;
 for(const block of answerBlocks(text)){
  const isList=block.kind==='ordered'||block.kind==='bullet';let node:HTMLElement;
  if(isList){if(!list||listKind!==block.kind||block.kind==='ordered'&&block.number!==previous+1){list=document.createElement(block.kind==='ordered'?'ol':'ul');if(block.kind==='ordered')(list as HTMLOListElement).start=block.number??1;fragment.append(list);listKind=block.kind;}node=document.createElement('li');list.append(node);previous=block.number??0;}else{list=undefined;node=document.createElement('p');if(block.kind==='lead')node.className='answer-lead';fragment.append(node);}
  for(const part of boldParts(block.text)){const span=document.createElement(part.bold?'strong':'span');span.textContent=part.text;node.append(span);}
 }
 host.replaceChildren(fragment);
}
