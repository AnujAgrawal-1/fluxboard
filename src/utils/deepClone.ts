export function deepClone<T>(obj: T): T {
  if (obj === null || typeof obj !== 'object') return obj;

  if (obj instanceof Date) return new Date(obj.getTime()) as T;

  if (Array.isArray(obj)) {
    return obj.map((item) => deepClone(item)) as T;
  }

  const cloned = {} as Record<string, unknown>;
  const source = obj as Record<string, unknown>;
  const keys = Object.keys(source);

  for (let i = 0; i < keys.length; i++) {
    cloned[keys[i]] = deepClone(source[keys[i]]);
  }

  return cloned as T;
}
