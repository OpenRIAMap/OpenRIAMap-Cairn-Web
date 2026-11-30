/** Resolve a startup candidate before publishing any map configuration. */
export async function selectStartupConfiguration<T, I>(options: {
  readIdentity(): Promise<I>;
  readCache(): Promise<T | undefined>;
  matches(value: T, identity: I): boolean;
  download(identity: I): Promise<T>;
  recover(error: unknown, cached?: T, target?: I): Promise<T>;
}): Promise<T> {
  // Observe both failures immediately; neither candidate activates the map.
  const remote = options.readIdentity().then(identity => ({identity}), error => ({error}));
  const cached = await options.readCache().catch(() => undefined);
  const result = await remote;
  if ('error' in result) return options.recover(result.error, cached);
  if (cached && options.matches(cached, result.identity)) return cached;
  try { return await options.download(result.identity); }
  catch (error) { return options.recover(error, cached, result.identity); }
}

export function withStartupTimeout<T>(task: Promise<T>, milliseconds: number, message: string): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(Error(message)), milliseconds);
    task.then(value => {clearTimeout(timer); resolve(value);}, error => {clearTimeout(timer); reject(error);});
  });
}
