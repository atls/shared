import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const release = JSON.parse(process.env.INPUT_RELEASE)
const image = JSON.parse(execFileSync('docker', ['buildx', 'imagetools', 'inspect',
  `${release.repository}@${release.digest}`, '--format', '{{json .Image}}'], { encoding: 'utf8' }))
if (image.os !== 'linux' || image.architecture !== 'amd64') throw new Error('Release candidate must be linux/amd64')
const directory = join(process.env.RUNNER_TEMP, 'image-release')
mkdirSync(directory, { recursive: true })
writeFileSync(join(directory, 'release.json'), JSON.stringify({ workspace: process.env.INPUT_WORKSPACE, release }))
