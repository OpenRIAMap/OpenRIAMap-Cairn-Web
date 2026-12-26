// Internal slot maps can contain undefined. Wire input is checked separately.
export function clone<T>(value:T):T {
  if(Array.isArray(value))return value.map(clone) as T;
  if(value===null||typeof value!=='object')return value;
  if(value instanceof Date)return new Date(value.getTime()) as T;
  return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,clone(v)])) as T;
}
