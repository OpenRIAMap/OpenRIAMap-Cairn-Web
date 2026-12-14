import type {ConfigPackageV3,WorkflowControl} from './types';

/** A scoped configuration patch; existing workflow identities and business schema stay intact. */
export function buildTurnoutCaptureConfiguration(source:ConfigPackageV3):ConfigPackageV3 {
  const config=structuredClone(source),create=config.workflows.find(w=>w.id==='c26-create-toj');
  if(!create)throw Error('缺少现有铁路道岔采集工作流。');
  const zh=(text:string)=>({zh:text,en:''});
  for(const node of config.nodes.filter(n=>n.path.class==='RIL'&&n.path.kind==='TOJ'))
    for(const field of node.fields)if(field.key==='Name')field.labels.zh='道岔名称';
  for(const workflow of config.workflows.filter(w=>w.id==='c26-create-toj'||w.id==='v3-editor-toj')){
    workflow.outputs[0].label=zh('道岔');
    const bindings=workflow.outputs[0].assignments;
    for(const step of workflow.steps)for(const control of step.controls??[]){
      const target=bindings.find(a=>a.expression===control.slot)?.target;
      if(target==='Name')control.label.zh='道岔名称';
      if(control.kind==='classificationPicker')control.label.zh='分类 · 道岔';
      if(control.kind==='dataset')control.label.zh='所属数据集 · 道岔';
      if(control.kind==='tagsExtensions')control.label.zh='标签与扩展 · 道岔';
      if(target==='lines'){
        delete control.structuredField;control.kind='group';control.label.zh='参与运行线';
        const search=structuredClone(workflow.steps.flatMap(s=>s.controls??[]).find(c=>c.slot===bindings.find(a=>a.target==='Default')?.expression)?.search);
        control.group={minItems:1,addLabel:zh('添加运行线'),itemFields:[
          {key:'ID',kind:'featureSearch',label:zh('运行线 ID'),required:true,search},
          {key:'Avaliable',kind:'toggle',label:zh('允许该运行线'),optionValueType:'boolean',defaultValue:true},
          {key:'IOMode',kind:'select',label:zh('接入方式'),required:true,optionValueType:'number',defaultValue:0,
            optionTable:{valueType:'number',rows:[{value:'0',label:zh('线路最近点（按位置判定进出）')},{value:'1',label:zh('从运行线接入道岔（线路末端）')},{value:'2',label:zh('由道岔接出至运行线（线路首端）')}]}}
        ]};
      }
    }
  }
  const form=create.steps.find(s=>s.kind==='form')!;
  const helpers:WorkflowControl[]=[
    {id:'toj-category-abbr',slot:'TOJ_CAT_ABBR',kind:'text',columns:1,label:zh('所属分类代号（用于 ID 组装，可选）'),valueNormalization:'abbr'},
    {id:'toj-abbr',slot:'TOJ_ABBR',kind:'text',columns:1,label:zh('字符简称（用于 ID 末尾）'),required:true,valueNormalization:'abbr'}
  ];
  for(const helper of helpers)if(!form.controls?.some(c=>c.id===helper.id))form.controls!.splice(1,0,helper);
  if(form.layout){const refs=helpers.map(c=>({kind:'control' as const,controlId:c.id}));form.layout=form.layout.filter(item=>item.kind!=='control'||!helpers.some(c=>c.id===item.controlId));form.layout.splice(1,0,...refs);}
  create.outputs[0].assignments.find(a=>a.target==='ID')!.expression='join("_",WorldPrefix+Kind,TOJ_CAT_ABBR,TOJ_ABBR)';
  const move=(ids:string[])=>{const index=ids.indexOf(create.id),target=ids.indexOf('external-trp-integrated');if(index<0||target<0)return ids;const next=ids.filter(id=>id!==create.id);next.splice(next.indexOf('external-trp-integrated'),0,create.id);return next;};
  const order=move(config.workflows.map(w=>w.id));config.workflows.sort((a,b)=>order.indexOf(a.id)-order.indexOf(b.id));
  if(config.application?.workflowAvailability)for(const world of Object.keys(config.application.workflowAvailability))config.application.workflowAvailability[world]=move(config.application.workflowAvailability[world]);
  return config;
}
