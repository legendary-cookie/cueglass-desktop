export type AnswerBlock={kind:'lead'|'paragraph'|'ordered'|'bullet';text:string;number?:number};
export function answerBlocks(text:string):AnswerBlock[]{
 let first=true;return text.split(/\r?\n/).map(line=>line.trim()).filter(Boolean).map(line=>{const ordered=line.match(/^(\d+)[.)]\s+(.+)$/),bullet=line.match(/^[-*•]\s+(.+)$/);const kind=first?'lead':ordered?'ordered':bullet?'bullet':'paragraph';first=false;return {kind,text:ordered?.[2]??bullet?.[1]??line,...(ordered?{number:Number(ordered[1])}:{})};});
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
