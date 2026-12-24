import {emptyRichText,safeRichTextLink,type RichTextDocument,type RichTextRun} from './richText';
/** Read only supported text styles; pasted DOM never becomes the stored format. */
export function richTextFromDOM(root:HTMLElement):RichTextDocument{
  const paragraphs:RichTextDocument['paragraphs']=[];let runs:RichTextRun[]=[];
  const end=()=>{paragraphs.push({runs:runs.length?runs:[{text:''}]});runs=[];};
  const visit=(node:Node,style:Omit<RichTextRun,'text'>={})=>{
    if(node.nodeType===Node.TEXT_NODE){if(node.textContent)runs.push({...style,text:node.textContent});return;}
    if(!(node instanceof HTMLElement)||['SCRIPT','STYLE','IFRAME','OBJECT','SVG','IMG'].includes(node.tagName))return;
    if(node.tagName==='BR'){runs.push({...style,text:'\n'});return;}
    const next={...style},s=node.style,size=parseFloat(s.fontSize)*(s.fontSize.endsWith('pt')?4/3:1);
    if(Number.isFinite(size)&&size>=8&&size<=72)next.fontSize=size;
    if(s.fontWeight==='normal'||s.fontWeight==='400')next.bold=false;
    if(s.fontStyle==='normal')next.italic=false;
    if(s.textDecoration==='none')next.underline=false;
    if(['B','STRONG'].includes(node.tagName)||s.fontWeight==='bold'||Number(s.fontWeight)>=600)next.bold=true;
    if(['I','EM'].includes(node.tagName)||s.fontStyle==='italic')next.italic=true;
    if(node.tagName==='U'||s.textDecoration.includes('underline'))next.underline=true;
    const color=s.color;if(color){const rgb=color.match(/^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/);if(rgb)next.color='#'+rgb.slice(1).map(n=>Number(n).toString(16).padStart(2,'0')).join('');else if(/^#[a-f\d]{6}$/i.test(color))next.color=color;}
    if(node.tagName==='A'&&safeRichTextLink(node.getAttribute('href')??'')){next.link=node.getAttribute('href')!;if(node.dataset.linkDefaultColor==='true')delete next.color;if(node.dataset.linkDefaultUnderline==='true')delete next.underline;}
    const block=['P','DIV','LI','H1','H2','H3','H4','H5','H6','TR'].includes(node.tagName);if(block&&runs.length)end();const count=paragraphs.length;for(const child of node.childNodes)visit(child,next);if(block&&(runs.length||paragraphs.length===count))end();
  };
  for(const node of root.childNodes)visit(node);if(runs.length)end();return paragraphs.length?{paragraphs}:emptyRichText();
}
