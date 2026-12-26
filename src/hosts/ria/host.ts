import {defaultApplicationSettings} from './applicationDefaults';

export const riaHost = {
  projectId: 'openriamap-ria',
  environmentId: 'web',
  defaults: defaultApplicationSettings,
  clock: {now: () => Date.now()},
};
