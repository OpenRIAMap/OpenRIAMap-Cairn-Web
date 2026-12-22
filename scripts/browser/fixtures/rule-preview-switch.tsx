import {createRoot} from 'react-dom/client';
import {RuntimePreviewProvider,RulePreviewScope,ConditionPreviewButton,MappingPreviewButton,useMappingPreview,ConnectedConfigRuntimePreview} from '../../../src/configStudio/RuntimePreviewContext';
import {basePointFromLegacy} from '../../../src/configStudio/pointSymbol';
import type {ConfigPackageV3} from '../../../src/configStudio/types';
import {validateConfigPackage} from '../../../src/configStudio/runtime';
import {defaultSymbolBehavior} from '../../../src/configStudio/c19Render';
const identity=await fetch('/configuration/current.json').then(r=>r.json());
const config=await fetch(identity.configUrl).then(r=>r.json()) as ConfigPackageV3;
const node=config.nodes.find(n=>n.path.class==='RIL'&&n.path.kind==='STA')!;
const base=node.geometryProfiles.Point!.zoomPriority.rules.find(r=>r.representation!=='hidden')!;
node.geometryProfiles.Point!.zoomPriority.rules=['A','B'].map((id,index)=>({...structuredClone(base),id,when:{zoom:{min:4,max:8},fields:{op:'all',items:[{kind:'fieldCompare',field:'bureau',operator:'eq',value:index?'X':'T'}]}},style:{pointSymbol:{kind:'shape',mode:'fixed',shape:{...basePointFromLegacy({},27),fill:{mode:'fixed',color:index?'#0055ee':'#ee2200'}}}}}));
for(const rule of node.geometryProfiles.Point!.zoomPriority.rules)if(rule.style?.pointSymbol?.kind==='shape')rule.style.pointSymbol.shape.behavior=defaultSymbolBehavior();
const report=validateConfigPackage(config);if(!report.valid)throw Error(JSON.stringify(report.issues.filter(i=>i.severity==='error')));
function MappingRow(){const preview=useMappingPreview([{id:'row-X',pins:[{field:'bureau',value:'X'}]}]);return <MappingPreviewButton preview={preview} row="row-X" index={0}/>;}
createRoot(document.querySelector('#root')!).render(<RuntimePreviewProvider config={config} node={node} scenario="singlePoint" onShow={()=>{}}>
  <div data-rule="A"><RulePreviewScope ruleId="A" geometry="Point"><ConditionPreviewButton/></RulePreviewScope></div>
  <div data-rule="B"><RulePreviewScope ruleId="B" geometry="Point"><MappingRow/></RulePreviewScope></div>
  <div style={{height:700}}><ConnectedConfigRuntimePreview config={config} node={node} scenario="singlePoint"/></div>
</RuntimePreviewProvider>);
