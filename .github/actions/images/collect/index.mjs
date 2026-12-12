import { appendFileSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { collectRecords } from './records.mjs'

const directory = process.env.INPUT_DIRECTORY
const records = readdirSync(directory).map((name) => JSON.parse(readFileSync(join(directory, name, 'release.json'), 'utf8')))
const releases = collectRecords(JSON.parse(process.env.INPUT_MATRIX), records)
appendFileSync(process.env.GITHUB_OUTPUT, `releases=${JSON.stringify(releases)}\n`)
