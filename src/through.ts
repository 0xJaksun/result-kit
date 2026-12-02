import { err, ok, type Result } from "./result";

export async function through<
  A extends unknown[],
  T,
  E extends Error,
  X extends Error
>(
  host: (run: (...args: A) => Promise<T>) => PromiseLike<T>,
  fn: (...args: A) => Result<T, E> | PromiseLike<Result<T, E>>,
  toError: (cause: unknown) => X
): Promise<Result<T, E | X>> {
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
    return failed ?? err(toError(cause));
  }
}
