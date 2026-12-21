import {StyleSheet} from 'react-native';
import {getPaletteVersion} from './colors';

type NamedStyles<T> = StyleSheet.NamedStyles<T>;

/**
 * Theme-reactive replacement for a module-level `StyleSheet.create`.
 *
 *   const styles = createThemedStyles(() => ({
 *     card: {backgroundColor: colors.surface},
 *   }));
 *
 * The factory reads the live `colors` palette. The compiled sheet is cached per
 * palette version, so it is rebuilt exactly once after each theme switch and
 * `styles.card` always resolves to the active theme. Usage is identical to a
 * regular StyleSheet object.
 */
export function createThemedStyles<T extends NamedStyles<T> | NamedStyles<any>>(
  factory: () => T & NamedStyles<any>,
): T {
  let cachedVersion = -1;
  let cached: T | null = null;

  const resolve = (): T => {
    const version = getPaletteVersion();
    if (!cached || cachedVersion !== version) {
      cached = StyleSheet.create(factory()) as T;
      cachedVersion = version;
    }
    return cached;
  };

  return new Proxy({} as T, {
    get: (_target, key) => (resolve() as Record<string | symbol, unknown>)[key],
    has: (_target, key) => key in (resolve() as object),
    ownKeys: () => Reflect.ownKeys(resolve() as object),
    getOwnPropertyDescriptor: (_target, key) => {
      const value = (resolve() as Record<string | symbol, unknown>)[key];
      return value === undefined
        ? undefined
        : {value, enumerable: true, configurable: true, writable: false};
    },
  });
}
