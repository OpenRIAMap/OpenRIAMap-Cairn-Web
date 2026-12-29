export type RangeRule={id:string;when?:{zoom?:{min?:number;max?:number}};representation?:string};
export function cardLayout(rules:RangeRule[]){
 return rules.length<=4&&rules.every((r,i)=>r.when?.zoom&&Object.keys(r.when).every(k=>k==='zoom')&&
   rules.slice(i+1).every(b=>(r.when?.zoom?.max??Infinity)<(b.when?.zoom?.min??0)||(b.when?.zoom?.max??Infinity)<(r.when?.zoom?.min??0)));
}
