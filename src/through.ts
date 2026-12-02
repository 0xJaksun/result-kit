import { ok, type Result } from "./result";

type AnyResult = Result<unknown, Error>;

type ValueOf<R> = R extends { readonly ok: true; readonly value: infer T }
  ? T
  : never;

type ErrorOf<R> = R extends { readonly ok: false; readonly error: infer E }
  ? E
  : never;

export function through<A extends unknown[], R extends AnyResult>(
  host: (run: (...args: A) => Promise<ValueOf<R>>) => PromiseLike<ValueOf<R>>,
  fn: (...args: A) => R | PromiseLike<R>
): Promise<Result<ValueOf<R>, ErrorOf<R>>>;
export async function through<A extends unknown[], T, E extends Error>(
  host: (run: (...args: A) => Promise<T>) => PromiseLike<T>,
  fn: (...args: A) => Result<T, E> | PromiseLike<Result<T, E>>
): Promise<Result<T, E>> {
  let failed: Result<never, E> | undefined;

  try {
    const value = await host(async (...args) => {
      failed = undefined;
      const result = await fn(...args);
      if (result.ok) return result.value;
      failed = result;
      throw result.error;
    });
    return failed ?? ok(value);
  } catch (cause) {
    if (failed) return failed;
    throw cause;
  }
}
