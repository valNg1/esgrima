// Branches UAT (uat-esg-0103, avatars-esg-0096) : le build doit échouer (donc aucun déploiement) si la cible Supabase n'est pas la base UAT.
const UAT_REF = 'dyxtnsfhpzhnlhvzddfh'
const UAT_BRANCHES = ['uat-esg-0103', 'avatars-esg-0096']
const onUatBranch = UAT_BRANCHES.includes(process.env.VERCEL_GIT_COMMIT_REF ?? '') || process.env.VITE_ESG_TARGET === 'uat'
if (!onUatBranch) process.exit(0)
let ok = false
try {
  const u = new URL(process.env.VITE_SUPABASE_URL ?? '')
  ok = u.protocol === 'https:' && u.hostname === `${UAT_REF}.supabase.co`
} catch { ok = false }
if (!ok) {
  console.error('GARDE UAT : VITE_SUPABASE_URL ne désigne pas le projet UAT. Build interrompu pour éviter toute connexion à PROD.')
  process.exit(1)
}
