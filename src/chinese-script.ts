import {Converter} from 'opencc-js';
import type {ChineseScript} from './languages';
// Whisper's prompt hint alone left 5 of 12 Mandarin test transcripts in Traditional characters,
// so the transcript is converted to the chosen script after transcription.
let toSimplified:((s:string)=>string)|undefined,toTraditional:((s:string)=>string)|undefined;
const han=/[㐀-鿿]/,kana=/[぀-ヿ]/;
export function chineseScriptText(text:string,script:ChineseScript):string{
 if(!han.test(text)||kana.test(text))return text; // no Chinese characters, or Japanese
 if(script==='traditional')return (toTraditional??=Converter({from:'cn',to:'tw'}))(text);
 return (toSimplified??=Converter({from:'t',to:'cn'}))(text);
}
