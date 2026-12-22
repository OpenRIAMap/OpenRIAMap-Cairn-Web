import {readLatestVerifiedFormalConfiguration} from '../configRuntime/formalConfiguration';

/** Resolve the chosen source as a verified configuration, identity and gallery. */
export const fetchFormalDefault = () => readLatestVerifiedFormalConfiguration();
export async function fetchFormalDefaultConfig() {
  return (await fetchFormalDefault()).config;
}
