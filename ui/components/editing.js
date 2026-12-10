const plain = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
export function equalEditValue(left, right) {
  if (Object.is(left, right)) return true;
  if (Array.isArray(left) && Array.isArray(right))
    return left.length === right.length && left.every((value, index) => equalEditValue(value, right[index]));
  if (!plain(left) || !plain(right)) return false;
  const keys = Object.keys(left);
  return keys.length === Object.keys(right).length && keys.every((key) =>
    Object.hasOwn(right, key) && equalEditValue(left[key], right[key]));
}

// Three-way merge: only independent fields are combined. Arrays are atomic so
// additions/removals/reordering never get silently paired by index.
export function mergeEdits(base, local, remote, choices = {}) {
  const conflicts = [];
  function visit(before, mine, saved, path) {
    if (equalEditValue(mine, before)) return structuredClone(saved);
    if (equalEditValue(saved, before) || equalEditValue(mine, saved)) return structuredClone(mine);
    if (plain(before) && plain(mine) && plain(saved)) {
      const value = {};
      for (const key of new Set([...Object.keys(before), ...Object.keys(mine), ...Object.keys(saved)])) {
        const child = visit(before[key], mine[key], saved[key], [...path, key]);
        if (child !== undefined) Object.defineProperty(value, key, { value: child, enumerable: true, writable: true, configurable: true });
      }
      return value;
    }
    const key = JSON.stringify(path), choice = choices[key];
    if (!['local', 'remote'].includes(choice)) conflicts.push({ key, path, local: mine, remote: saved });
    return structuredClone(choice === 'local' ? mine : saved);
  }
  return { data: visit(base, local, remote, []), conflicts };
}

export function downloadDraft(data) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
  const anchor = document.createElement('a');
  anchor.href = url; anchor.download = 'rascunho-as-torres.json';
  document.body.append(anchor); anchor.click(); anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
