/**
 * ボタンに結ばれた label（`<label for>`。Field のラベル）の id。無ければ undefined。
 *
 * コンボボックスのボタンが開く一覧（listbox・tree）に、名前を付けるために使う。一覧の aria-labelledby にボタンそのものを
 * 指すと、名前の計算は、コンボボックスの「いまの値」を返す（一覧が「配送方法」ではなく「通常便」と読まれる）。
 * label を直に指せば、ボタンと同じ名前になる。
 */
export function labelIdOf(control: HTMLButtonElement | null): string | undefined {
  return control?.labels[0]?.id || undefined;
}
