import type { ReflectionSessionModel } from "./worker"

export function resolveMemorySessionModel(eventContext: unknown): ReflectionSessionModel | undefined {
  if (!isRecord(eventContext)) return undefined
  let model: unknown
  try {
    model = eventContext.model
  } catch (error) {
    // senpi's model getter asserts the runner is active: after dispose (print-mode quit),
    // session replacement, or runtime reload it throws the stale-ctx guard. A launch probing a
    // retired ctx must read as "no session model", not throw into the reflection launch.
    if (!isStaleExtensionContextError(error)) throw error
    return undefined
  }
  if (!isRecord(model)) return undefined
  const provider = model.provider
  const id = model.id
  if (typeof provider !== "string" || provider.length === 0) return undefined
  if (typeof id !== "string" || id.length === 0) return undefined
  return { provider, id }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value)
}

const STALE_EXTENSION_CONTEXT_PREFIXES = [
  "This extension ctx is stale after session replacement or reload.",
  "stale extension generation after reload",
] as const

function isStaleExtensionContextError(error: unknown): boolean {
  return error instanceof Error
    && STALE_EXTENSION_CONTEXT_PREFIXES.some((prefix) => error.message.startsWith(prefix))
}
