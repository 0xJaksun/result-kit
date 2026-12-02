import { err, ok, type Result } from "./result";

export function attempt<T, E extends Error>(
  fn: () => PromiseLike<T>,
  toError: (cause: unknown) => E
): Promise<Result<T, E>>;
export function attempt<T, E extends Error>(
  fn: () => T,
  toError: (cause: unknown) => E
): Result<T, E>;
export function attempt<T, E extends Error>(
  fn: () => T | PromiseLike<T>,
  toError: (cause: unknown) => E
): Result<T, E> | Promise<Result<T, E>> {
  try {
    const value = fn();
    return isPromiseLike(value) ? settle(value, toError) : ok(value);
  } catch (cause) {
    return err(toError(cause));
  }
}

async function settle<T, E extends Error>(
  pending: PromiseLike<T>,
  toError: (cause: unknown) => E
): Promise<Result<T, E>> {
  try {
    return ok(await pending);
  } catch (cause) {
    return err(toError(cause));
  }
}

function isPromiseLike<T>(value: T | PromiseLike<T>): value is PromiseLike<T> {
  return (
    typeof value === "object" &&
    value !== null &&
    "then" in value &&
    typeof value.then === "function"
  );
}
