// Source names and default branches are controlled here, never by a submission.
// A paper revision can advance independently of a software or proof pin.
import { isHeld } from './paper_manifest.mjs';

const sources = [
  ['platonic-manifolds', 'main', 'Manifold & Zero-NN'],
  ['foundation', 'main', 'Physics & Cosmology', 'Foundation'],
  ['geometry-of-consciousness', 'master', 'Mind & memory'],
  ['coherence-core', 'main', 'Mind & memory'],
  ['living-mind', 'main', 'Mind & memory'],
  ['developmental-organism', 'main', 'Mind & memory'],
  ['coherence-llm', 'main', 'Memory & Compression'],
  ['llama.cpp-fold', 'fold-kv', 'Memory & Compression'],
  ['coherence-compression', 'main', 'Memory & Compression'], // Frozen historical source.
];

export const paperSources = sources.map(([id, branch, track, name = id]) => ({
  id, branch, track, repo: 'project-89/' + name,
  frozen: id === 'coherence-compression',
  rootPaper: id === 'geometry-of-consciousness',
}));

export function paperSource(name) {
  const source = paperSources.find(s => s.id === name || s.repo === name);
  if (!source) throw new Error('Unregistered paper source');
  return source;
}

// Keep these decisions shared by discovery, the offline reviewer and the CI
// coverage check. Do not even parse the owner-held EEG record or research folders.
export function paperLocation(source, filename) {
  if (source.rootPaper && filename === 'paper.json') return { folder:source.id, subpath:'' };
  const match = /^papers\/([\w-][\w.-]*)\/paper\.json$/.exec(filename);
  if (!match || privateFolder(match[1])) return null;
  return { folder:match[1], subpath:'papers/' + match[1] };
}

export function privateFolder(folder) {
  return isHeld(folder) || /^(?:drafts?|private|held|embargoed)$/i.test(folder);
}
