import mirror from '../public/project-assets-web.json' with { type: 'json' };

export default function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Vercel-CDN-Cache-Control', 'no-store');
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'method-not-allowed' });
  }
  const nonce = new URL(req.url ?? '/', 'https://cairn.invalid').searchParams.get('nonce');
  if (!/^[a-f0-9]{32}$/.test(nonce ?? '')) return res.status(400).json({ error: 'invalid-nonce' });
  const {
    VERCEL_PROJECT_ID: projectId,
    VERCEL_DEPLOYMENT_ID: deploymentId,
    VERCEL_GIT_COMMIT_SHA: commitSha,
    VERCEL_ENV: environment,
    VERCEL_URL: deploymentHost,
  } = process.env;
  const { configurationSha256, gallerySha256 } = mirror;
  if (!/^prj_[a-zA-Z0-9]+$/.test(projectId ?? '') || !/^dpl_[a-zA-Z0-9]+$/.test(deploymentId ?? '')
    || !/^[a-f0-9]{40}$/.test(commitSha ?? '') || !['production', 'preview', 'development'].includes(environment)
    || mirror.schemaVersion !== 'cairnmap.project-web-mirror.v1'
    || !/^[a-f0-9]{64}$/.test(configurationSha256 ?? '') || !/^[a-f0-9]{64}$/.test(gallerySha256 ?? '')) {
    return res.status(503).json({ error: 'deployment-identity-unavailable' });
  }
  return res.status(200).json({
    schemaVersion: 'cairnmap.web-deployment-identity.v1',
    nonce, projectId, deploymentId, commitSha, environment, configurationSha256, gallerySha256,
    deploymentUrl: /^[a-z0-9-]+\.vercel\.app$/i.test(deploymentHost ?? '') ? `https://${deploymentHost}` : null,
  });
}
