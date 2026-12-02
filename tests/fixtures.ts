import { readFileSync } from 'node:fs'
import { join } from 'node:path'

// A recorded API answer under tests/fixtures/ (paths from the project root, where vitest runs).
export function fixture(path: string): unknown {
	return JSON.parse(readFileSync(join(process.cwd(), 'tests', 'fixtures', path), 'utf8'))
}
