import { posix as path } from 'node:path'
import ts from 'typescript'

function layer(file) {
  const [, area, group] = file.split('/')
  if (area === 'features') return `features/${group}`
  if (area !== 'components') return area
  if (group === 'animate-ui') return 'ui'
  return group
}

// Each layer can use its own files, except routes. Feature names stay distinct.
function canImport(from, to) {
  if (to === 'pages') return false
  if (from === to || from === 'pages') return true
  if (to === 'layouts') return false
  if (to === 'features' || to.startsWith('features/'))
    return ['sections', 'layout'].includes(from)
  if (to === 'sections') return false
  if (to === 'layout') return ['layouts', 'sections'].includes(from)
  if (to === 'stories')
    return from === 'sections' || from.startsWith('features/')
  if (to === 'ui') return !['lib', 'data'].includes(from)
  return true
}

// Resolve both aliases and relative paths. Astro frontmatter is TypeScript,
// while templates and inline browser scripts need separate rendered checks.
export function structureViolations(file, source) {
  if (!/\.(?:astro|[jt]sx?)$/.test(file)) return []
  const code = file.endsWith('.astro')
    ? (source.split(/^---\s*$/m)[1] ?? '')
    : source
  const errors = []
  if (path.dirname(file) === 'src/components') {
    errors.push(
      'Place components in a named folder. See docs/site-structure.md.',
    )
  }
  for (const { fileName } of ts.preProcessFile(code, true, true)
    .importedFiles) {
    if (!/^(?:@|\.\.?)\//.test(fileName)) continue
    const target = fileName.startsWith('@/')
      ? path.join('src', fileName.slice(2))
      : path.join(path.dirname(file), fileName)
    if (!canImport(layer(file), layer(target)))
      errors.push(
        `Invalid import direction to ${fileName}. See docs/site-structure.md.`,
      )
  }
  return errors
}
