import {describe,it,expect,vi} from 'vitest';
import {answerBlocks,boldParts,renderAnswer,splitInlineList} from '../src/ui/answer-format';
describe('answer presentation',()=>{
 it('promotes the first nonempty line and preserves list numbers and plain paragraphs',()=>{
  expect(answerBlocks('\n Direct answer\r\n\n3. First point\n4) Next point\n- A bullet\n* Another\n• Last\nPlain paragraph')).toEqual([{kind:'lead',text:'Direct answer'},{kind:'ordered',text:'First point',number:3},{kind:'ordered',text:'Next point',number:4},{kind:'bullet',text:'A bullet'},{kind:'bullet',text:'Another'},{kind:'bullet',text:'Last'},{kind:'paragraph',text:'Plain paragraph'}]);
 });
 it('keeps markup and incomplete streamed bold as literal text',()=>{
  expect(boldParts('<img onerror=alert(1)> **safe** **unfinished')).toEqual([{text:'<img onerror=alert(1)> ',bold:false},{text:'safe',bold:true},{text:' **unfinished',bold:false}]);expect(answerBlocks('')).toEqual([]);
 });
 it('handles a numbered opening and preserves unsupported formatting',()=>{
  expect(answerBlocks('1. **Start here**\n## Heading\n`code`')).toEqual([{kind:'lead',text:'**Start here**',number:1},{kind:'paragraph',text:'## Heading'},{kind:'paragraph',text:'`code`'}]);
 });
 it('keeps fenced code literal and preserves indentation and blank lines while streaming',()=>{
  const code='def f():\n    if True:\n\n\t    return "<b>**literal**</b>"  ';
  const text='  Approach  \n```python\n'+code;
  const blocks=[{kind:'lead',text:'Approach'},{kind:'code',text:code}];
  expect(answerBlocks(text)).toEqual(blocks);
  expect(answerBlocks(text+'\n```\n  1. After code  ')).toEqual([...blocks,{kind:'ordered',text:'After code',number:1}]);
  const makeNode=(tag:string)=>({tag,textContent:'',append:vi.fn()});
  const fragment=makeNode('fragment'),host={replaceChildren:vi.fn()};
  const elements=new Map<string,ReturnType<typeof makeNode>>();
  vi.stubGlobal('document',{createDocumentFragment:()=>fragment,createElement:(tag:string)=>{const node=makeNode(tag);elements.set(tag,node);return node;}});
  try {
   renderAnswer(host as unknown as HTMLElement,text);
   expect(fragment.append).toHaveBeenCalledWith(elements.get('pre'));
   expect(elements.get('pre')?.append).toHaveBeenCalledWith(elements.get('code'));
   expect(elements.get('code')?.textContent).toBe(code);
  }finally{vi.unstubAllGlobals();}
 });
});
describe('inline numbered lists',()=>{
 it('splits a 1,2,3 run written on one line',()=>{expect(splitInlineList('我的主要缺点是过于追求完美。1. Situation： A。2. Task： B。3. Action： C')).toEqual(['我的主要缺点是过于追求完美。','1. Situation： A。','2. Task： B。','3. Action： C']);});
 it('leaves numbers that are not a list alone',()=>{expect(splitInlineList('p99 dropped 420ms to 180ms in 3.5 weeks.')).toEqual(['p99 dropped 420ms to 180ms in 3.5 weeks.']);expect(splitInlineList('Step 2. only')).toEqual(['Step 2. only']);});
 it('feeds answerBlocks',()=>{expect(answerBlocks('Lead. 1. One 2. Two').map(b=>b.kind)).toEqual(['lead','ordered','ordered']);});
});
