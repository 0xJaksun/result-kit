import type { AppError } from "./error";
import { ok, type Result } from "./result";

export type TypedResponse<Status extends number, Body> = Omit<
  Response,
  "status" | "json"
> & { readonly status: Status; json(): Promise<Body> };

type Row<Input> =
  | readonly [number]
  | readonly [number, object | ((input: Input) => object)];

type Rows<T, E extends AppError> = { readonly ok: Row<T> } & {
  readonly [K in E["kind"]]: Row<Extract<E, { readonly kind: K }>>;
};

type Only<R, Keys> = { readonly [K in Exclude<keyof R, Keys>]: never };

type Reply<R, Default> = R extends readonly [infer Status extends number]
  ? TypedResponse<Status, Default>
  : R extends readonly [infer Status extends number, infer B]
  ? TypedResponse<Status, B extends (...args: never[]) => infer Sent ? Sent : B>
  : never;

type AnyRows = Record<string, readonly [number, unknown?]>;

export function toResponse<const R extends Rows<never, never>>(
  rows: R & Only<R, "ok">
): Reply<R["ok"], never>;
export function toResponse<T, E extends AppError, const R extends Rows<T, E>>(
  result: Result<T, E>,
  rows: R & Only<R, "ok" | E["kind"]>
):
  | Reply<R["ok"], never>
  | { [K in E["kind"]]: Reply<R[K], { kind: K }> }[E["kind"]];
export function toResponse(
  ...args: [AnyRows] | [Result<unknown, AppError>, AnyRows]
): Response {
  const [result, rows] = args.length === 1 ? [ok(undefined), args[0]] : args;

  const key = result.ok ? "ok" : result.error.kind;
  const input = result.ok ? result.value : result.error;
  const fallback = result.ok ? undefined : { kind: key };

  const [status, body] = rows[key] ?? [500];
  const payload = typeof body === "function" ? body(input) : body ?? fallback;

  return payload === undefined
    ? new Response(null, { status })
    : Response.json(payload, { status });
}
