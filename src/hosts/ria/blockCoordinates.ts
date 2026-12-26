import {safeInteger} from '../../core/foundation/values';
import type {WorldPoint} from '../../core/foundation/geometry';

/** RIA capture adapter. Only integer cell input goes through this conversion. */
export function blockCentre(x:number, z:number): WorldPoint {
  const centre = (n:number) => {
    const value = safeInteger(n) + 0.5;
    if (Number.isInteger(value)) throw Error('CENTRE_PRECISION_LOSS');
    return value;
  };
  return {x:centre(x), z:centre(z)};
}

export function blockIndex(value:number):number {
  return safeInteger(Math.floor(value));
}
