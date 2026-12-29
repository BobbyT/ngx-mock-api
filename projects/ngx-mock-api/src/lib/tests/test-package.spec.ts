/// <reference types="node" />
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const libDir = join(dirname(fileURLToPath(import.meta.url)), '..')

describe('Test package.json', () => {

    it('should declare every imported package', () => {
        const pkg = JSON.parse(readFileSync(join(libDir, '../../package.json'), 'utf8'))
        const declared = Object.keys({ ...pkg.dependencies, ...pkg.peerDependencies })

        const imported = readdirSync(libDir)
            .filter(file => file.endsWith('.ts'))
            .flatMap(file => [...readFileSync(join(libDir, file), 'utf8').matchAll(/(?:from|import)\s+['"]([^.'"][^'"]*)['"]/g)])
            .map(([, name]) => name.split('/').slice(0, name.startsWith('@') ? 2 : 1).join('/'))

        expect(imported).toContain('path-to-regexp')
        expect(declared).toEqual(expect.arrayContaining(imported))
    })
})
