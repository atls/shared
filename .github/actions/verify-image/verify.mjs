import { spawn } from 'node:child_process'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const {
  INPUT_IMAGE: image,
  INPUT_WORKSPACE: workspace,
  INPUT_BUILDER: builder,
  INPUT_BUILDPACK: buildpack,
  INPUT_BUILDENV: buildEnv = '',
  ...environment
} = process.env

const args = [
  'build', image,
  '--builder', builder,
  '--buildpack', buildpack,
  '--env', `WORKSPACE=${workspace}`,
  '--env', 'SKILLS_NPM_TOKEN',
  '--trust-builder',
]
let directory

try {
  if (buildEnv) {
    directory = await mkdtemp(join(tmpdir(), 'pack-verify-'))
    const file = join(directory, 'env')
    await writeFile(file, buildEnv.endsWith('\n') ? buildEnv : `${buildEnv}\n`, {
      mode: 0o600,
    })
    args.push('--env-file', file)
  }

  const code = await new Promise((resolve, reject) => {
    const child = spawn('pack', args, {
      cwd: process.env.GITHUB_WORKSPACE || process.cwd(),
      env: environment,
      stdio: 'inherit',
    })
    child.once('error', reject)
    child.once('exit', (code) => resolve(code ?? 1))
  })
  process.exitCode = code
} finally {
  if (directory) await rm(directory, { recursive: true, force: true })
}
