import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {authorize,compareControls,digest,guarded,inventoryPath,statePath} from './core-trust.mjs';
import {validateGraph,check} from './core-boundary.mjs';

const read=p=>readFileSync(p,'utf8');
const inventory=read(inventoryPath);
const state=JSON.parse(read(statePath));
const id='OpenRIAMap/OpenRIAMap-Cairn-Web';
test('V09 trusted Web only; refuse stale, frozen, reverse and external state',()=>{
  authorize(state,id,inventory);
  for(const change of [{sequence:2},{handover:'web-0002'},{version:'0.1.0-rc.1'},
    {toolVersion:'1.0.0'},{authority:'S11-3'},{archiveSha256:'e70cb4d3b219bfef26306b6cac8b279dde422238de15b763b7d41c248c26e2b3'},
    {approval:{...state.approval,approvedStage:'S11-2'}},{sequence:0},{sequence:1},{handover:'web-0001'},{direction:'none'},{targets:[]},{sourceCommit:''},{version:'latest'},{archiveSha256:'unapproved'},{owner:'external'},{targets:['mirror']},{previous:'branch'},
    {phase:'frozen'},{direction:'reverse'},{handover:'web-0000'},{scope:'public'},{base:''}])
    assert.throws(()=>authorize({...state,...change},id,inventory),/untrusted/);
  assert.throws(()=>authorize(state,'another/repository',inventory),/untrusted/);
  assert.throws(()=>authorize(null,id,inventory),/untrusted/);
  assert.throws(()=>authorize(state,id,inventory+' '),/untrusted/);
  const controls=Object.fromEntries(guarded.map(p=>[p,digest(read(p))]));
  compareControls(controls,controls);
  for(const path of guarded)
    assert.throws(()=>compareControls(controls,{...controls,[path]:'changed'}),/drift/);
});
test('portable graph allows a closed leaf and rejects host, type and dynamic leaks',()=>{
  const a='packages/core/index.ts',b='packages/studio-core/index.ts';
  const list={entries:{core:a,studio:b},inputs:[a,b]};
  const probe=(src,ui="export * from '../core'")=>validateGraph(list,p=>p===a?src:ui);
  assert.equal(probe('export const x = 1').size,2);
  for(const line of ["import 'react'","export * from '../studio-core'",
    "import type {A} from '../../src/hosts/ria/index'","type A=import('../../src/project').T",
    "void import('./' + id)","require('fs')","window.localStorage",'globalThis.fetch',
    "export const link='https://invalid.example'","/// <reference types=\"node\" />"])
    assert.throws(()=>probe(line),/dependency|boundary|reference|host API|project binding/,line);
  assert.throws(()=>probe('export {}',"import './missing'"),/boundary/);
  assert.throws(()=>validateGraph({...list,entries:{core:a}},()=>''),/unreachable/);
});
test('actual Core, StudioCore and forwarding inventory',()=>{
  const {list,graph}=check();
  assert.equal(graph.size,list.inputs.length);
  assert.deepEqual(Object.keys(list.entries).sort(),['configuration','data','dataSourceSelection','display',
    'format','foundation','navigation','studio-core','workflow']);
  console.log('Checked',graph.size,'portable sources and',Object.keys(list.bridges).length,'forwarders');
});
