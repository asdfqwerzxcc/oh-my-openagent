import { describe, expect, test } from "bun:test"

import { resolveParentCacheReusable, resolveParentContextTokens, resolveParentSessionFile } from "./session-context-resolver"

const STALE = "This extension ctx is stale after session replacement or reload. Do not use a captured pi or command ctx after ctx.newSession(), ctx.fork(), ctx.switchSession(), or ctx.reload()."

function staleCtx() {
  // Mirrors senpi runner.ts createContext(): guarded getters throw once the runner is invalidated
  // (dispose after print-mode quit, session replacement, or runtime reload).
  return {
    get modelRegistry() { throw new Error(STALE) },
    get model() { throw new Error(STALE) },
    get sessionManager() { throw new Error(STALE) },
    getContextUsage() { throw new Error(STALE) },
  }
}

describe("launch resolvers against a retired ctx (reviewer print-mode dispose)", () => {
  test("#given the ctx retired by dispose #when the parent probes run #then stale throws become undefined/false and foreign errors still propagate", () => {
    // given: parent probes read sessionManager / getContextUsage off the captured ctx
    const ctx = staleCtx()
    expect(resolveParentContextTokens(ctx)).toBeUndefined()
    expect(resolveParentCacheReusable(ctx)).toBeFalse()
    expect(resolveParentSessionFile(ctx)).toBeUndefined()

    // and: a foreign throw is a real failure, not a retirement
    const broken = { getContextUsage() { throw new Error("disk full") } }
    expect(() => resolveParentContextTokens(broken)).toThrow("disk full")
  })
})
