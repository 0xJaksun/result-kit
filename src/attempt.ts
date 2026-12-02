import { err, ok, type Result } from "./result";

type ErrorClass<E extends Error> = new (
  message: string,
  options?: ErrorOptions
) => E;

type ErrorMapper<E extends Error> = (cause: unknown) => E;

export function attempt<T, E extends Error>(
  fn: () => PromiseLike<T>,
  onThrow: ErrorClass<E> | ErrorMapper<E>
): Promise<Result<T, E>>;
export function attempt<T, E extends Error>(
  fn: () => T,
  onThrow: ErrorClass<E> | ErrorMapper<E>
): Result<T, E>;
export function attempt<T, E extends Error>(
  fn: () => T | PromiseLike<T>,
  onThrow: ErrorClass<E> | ErrorMapper<E>
): Result<T, E> | Promise<Result<T, E>> {
  try {
    const value = fn();
    return isPromiseLike(value) ? settle(value, onThrow) : ok(value);
  } catch (cause) {
    return err(toError(onThrow, cause));
  }
}

async function settle<T, E extends Error>(
  pending: PromiseLike<T>,
  onThrow: ErrorClass<E> | ErrorMapper<E>
): Promise<Result<T, E>> {
  try {
    return ok(await pending);
  } catch (cause) {
    return err(toError(onThrow, cause));
  }
}

function toError<E extends Error>(
  onThrow: ErrorClass<E> | ErrorMapper<E>,
  cause: unknown
): E {
  if (!isErrorClass(onThrow)) return onThrow(cause);
  const message = cause instanceof Error ? cause.message : String(cause);
  return new onThrow(message, { cause });
}

function isErrorClass<E extends Error>(
  onThrow: ErrorClass<E> | ErrorMapper<E>
): onThrow is ErrorClass<E> {
  return onThrow.prototype instanceof Error;
}

function isPromiseLike<T>(value: T | PromiseLike<T>): value is PromiseLike<T> {
  return (
    typeof value === "object" &&
    value !== null &&
    "then" in value &&
    typeof value.then === "function"
  );
}
