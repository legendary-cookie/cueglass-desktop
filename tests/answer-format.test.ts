import {describe,it,expect} from 'vitest';
import {answerBlocks,boldParts} from '../src/ui/answer-format';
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
});
