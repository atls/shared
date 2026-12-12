export function collectRecords(matrix, records) {
  const expected = new Set(matrix.map(({ workspace }) => workspace))
  if (expected.size !== matrix.length || records.length !== expected.size) throw new Error('Incomplete or duplicate candidate set')
  for (const record of records) {
    if (!expected.delete(record.workspace)) throw new Error('Unexpected or duplicate candidate workspace')
  }
  if (expected.size) throw new Error('Missing candidate workspace')
  return records.map(({ release }) => release)
}
