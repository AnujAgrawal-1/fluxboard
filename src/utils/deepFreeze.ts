export function deepFreeze<T extends object>(obj: T): Readonly<T> {
  if (import.meta.env.DEV) {
    Object.freeze(obj);

    const propNames = Object.getOwnPropertyNames(obj) as Array<keyof T>;
    for (let i = 0; i < propNames.length; i++) {
      const value = obj[propNames[i]];
      if (value !== null && typeof value === 'object' && !Object.isFrozen(value)) {
        deepFreeze(value as object);
      }
    }
  }
  return obj;
}
