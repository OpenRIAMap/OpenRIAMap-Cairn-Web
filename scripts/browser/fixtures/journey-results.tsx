import {updateParticipant} from '@/components/Navigation/participant';
import {createRoot} from 'react-dom/client';
import {NavigationPanel} from '@/components/Navigation/NavigationPanel';
import {highlights, JourneyCards} from '@/components/Navigation/Journey';
import type {JourneyPlan} from '@/core/project/crossNetwork';
import MobileBottomSheet from '@/components/Mobile/MobileBottomSheet';
import {navigationPadding} from '@/components/Map/navigationPadding';
import {applyApplicationSettings} from '@/core/project/applicationRuntime';
import {setRuntimeConfiguration} from '@/configRuntime/runtimeDataView';
import {migratePackageToContract} from '@/configStudio/contractMigration';
import {getRuleDataSourceSnapshot} from '@/components/Rules/data/formalDataSourceRuntime';
import {registerCurrentRuleDataset} from '@/components/Rules/data/ruleDataSources';
import type {Coordinate} from '@/types';
import type {RouteHighlightData} from '@/components/Map/RouteHighlightLayer';
import '@/styles/index.css';

const sha = 'ac0dac7c11fed08005f6ccea1725f4d6cf8a521404d5e1d55c996d145f2c0133';
const original = await fetch('/configuration/releases/' + sha + '/config.json').then(r => r.json());
const candidate = migratePackageToContract(original, 28).config;
const root = createRoot(document.getElementById('root')!);

// Two separate one-way approaches to the same destination.
// Use the same in-memory snapshot interface as the map, never a remote world.
const features = [10, 100].flatMap(x => {
  const point = {Class:'TPT', SKind:'NOM', World:'zth', Type:'Points'};
  return [
    {...point, ID:'warp-'+x, Kind:'WRP', Name:'出口'+x, WRPointI2D:'key-'+x, CoordP:[[1000+x,64,0]]},
    {...point, ID:'trigger-'+x, Kind:'TPP', Name:'入口'+x, TGTWarp:'warp-'+x, CoordP:[[x,64,0]]},
  ];
});
let config = original;
let clearVersion = 0;
const state = {
  route: null as RouteHighlightData | {coord:Coordinate}[] | null,
  focus: null as Coordinate | null,
  padding: navigationPadding(document.documentElement),
  mobile: false,
  changeIdentity: updateParticipant,
  world: 'zth',
  changeWorld(world: string) { state.world = world; render(); },
  extraRoad() {
    const table=candidate.lookupTables.find(x=>x.id==='road-travel-modes')!;
    table.rows.push({...table.rows[1],value:'LOCAL',label:{zh:'本机',en:'Local'}});
    state.activate(28);
  },
  activate(version:27|28) {
    config = version === 27 ? original : candidate;
    setRuntimeConfiguration(config);
    applyApplicationSettings(config.application);
    const source = getRuleDataSourceSnapshot('zth');
    const dataset = {...source, worldId:'zth', sourceGeneration:source.generation,
      mergeVersion:1, formalVersion:1, releaseId:'journey-test', loadedAt:Date.now(), features};
    registerCurrentRuleDataset(world => world === 'zth' ? dataset : undefined);
    render();
  },
  clear() {
    state.route = null;
    clearVersion++;
    render();
  },
  // Exercise the budget notice without making CI solve an enormous graph.
  partial(withPlan = false) {
    const point = (x: number) => ({x, y:64, z:0});
    const plan: JourneyPlan = {
      time:8, cost:8, walk:0, flight:0, changes:1, transfers:0, breaks:0, returned:false,
      legs:[
        {network:'rail', from:'A', to:'B', seconds:3, distance:40, label:'测试线', direction:1, coords:[point(0),point(40)]},
        {from:'B', to:'C', seconds:0, distance:0, label:'换乘', operation:'手动操作', coords:[point(40)]},
        {network:'road', from:'C', to:'D', seconds:5, distance:20, label:'测试路', coords:[point(45),point(65)]},
      ],
    };
    root.render(<JourneyCards result={{status:'truncated', plans:withPlan ? [plan] : [], scanned:1, expanded:0}}
      select={choice => { state.route = highlights(choice); }} />);
  },
};
function render() {
  const panel = <NavigationPanel configRuntime={config} stations={[]} lines={[]} landmarks={[]} worldId={state.world}
    routeClearVersion={clearVersion}
    onRouteFound={(route, results) => {
      state.route = route;
      state.padding = navigationPadding(document.documentElement, results);
    }}
    onPointClick={(point, results) => {
      state.focus = point;
      state.padding = navigationPadding(document.documentElement, results);
    }} onClose={() => root.unmount()} />;
  root.render(state.mobile
    ? <MobileBottomSheet open onClose={() => root.unmount()} onToggleCollapsed={() => {}}>{panel}</MobileBottomSheet>
    : <div data-panel-id="navigation" style={{width:288}}>{panel}</div>);
}
Object.assign(window, {journeyTest:state});
state.activate(27);
