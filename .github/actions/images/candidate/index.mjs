import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const expectedRevision = process.env['INPUT_EXPECTED-REVISION'] ?? ''
const expectedVersion = process.env['INPUT_EXPECTED-VERSION'] ?? ''
const verifyLabels = process.env['INPUT_VERIFY-LABELS'] === 'true' || expectedRevision || expectedVersion
if (verifyLabels && (!expectedRevision || !expectedVersion)) {
  throw new Error('Release label verification requires both revision and version')
}

const release = JSON.parse(process.env.INPUT_RELEASE)
const image = JSON.parse(execFileSync('docker', ['buildx', 'imagetools', 'inspect',
  `${release.repository}@${release.digest}`, '--format', '{{json .Image}}'], { encoding: 'utf8' }))
if (image.os !== 'linux' || image.architecture !== 'amd64') throw new Error('Release candidate must be linux/amd64')

if (verifyLabels) {
  const labels = image.config?.Labels ?? {}
  if (labels['org.opencontainers.image.revision'] !== expectedRevision) throw new Error('Release candidate OCI revision differs from the release plan')
  if (release.version !== expectedVersion || labels['org.opencontainers.image.version'] !== expectedVersion) {
    throw new Error('Release candidate version differs from the release plan')
  }
}

const directory = join(process.env.RUNNER_TEMP, 'image-release')
mkdirSync(directory, { recursive: true })
writeFileSync(join(directory, 'release.json'), JSON.stringify({ workspace: process.env.INPUT_WORKSPACE, release }))
