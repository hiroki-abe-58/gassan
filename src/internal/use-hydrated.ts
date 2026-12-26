import { useSyncExternalStore } from 'react';

const subscribeNothing = (): (() => void) => () => undefined;

/**
 * hydration を終えたか。サーバーと hydration の間は false、ブラウザだけで描くときは初めから true。
 * サーバーとブラウザで食い違う中身（時間帯・いまの時刻で決まる中身）を、hydration の後に出すために使う。
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribeNothing,
    () => true,
    () => false,
  );
}
