import { describe, expect, test } from "bun:test"

import { resolveMemoryModelRegistry } from "./model-registry-resolver"
import { ModelRegistry, ModelRuntime } from "../../senpi-test-runtime"

describe("resolveMemoryModelRegistry", () => {
  test("#given a live ctx holding the concrete senpi registry #when resolved from event context #then that exact instance is returned", () => {
    // given
    const registry = new ModelRegistry(ModelRuntime.createSync({ modelsPath: null }))

    // when / then
    expect(resolveMemoryModelRegistry({ modelRegistry: registry })).toBe(registry)
  })

  test("#given a structurally registry-shaped object that is not the concrete class #when resolved #then the boundary rejects it", () => {
    // given: an in-process child needs the real ModelRegistry (auth storage, model runtime, dynamic
    // providers), so a lookalike port must not cross this boundary.
    const lookalike = {
      getAvailable: () => [],
      find: () => undefined,
    }

    // when / then
    expect(resolveMemoryModelRegistry({ modelRegistry: lookalike })).toBeUndefined()
  })

  test("#given an incomplete registry #when resolved #then the unsafe boundary is rejected", () => {
    expect(resolveMemoryModelRegistry({ modelRegistry: { getAvailable: () => [] } })).toBeUndefined()
  })
})

const STALE = "This extension ctx is stale after session replacement or reload. Do not use a captured pi or command ctx after ctx.newSession(), ctx.fork(), ctx.switchSession(), or ctx.reload()."

describe("resolveMemoryModelRegistry against a retired ctx", () => {
  test("#given a live ctx then retired #when resolved at launch #then undefined, never a stale throw; foreign getter errors propagate", () => {
    // given: a live ctx holding the concrete registry, then retired by dispose
    const registry = new ModelRegistry(ModelRuntime.createSync({ modelsPath: null }))
    let retired = false
    const ctx = {
      get modelRegistry() {
        if (retired) throw new Error(STALE)
        return registry
      },
    }
    expect(resolveMemoryModelRegistry(ctx)).toBe(registry)

    // when: the session is disposed (print-mode quit / replacement) and launch probes again
    retired = true

    // then: the resolver reports "no registry" instead of throwing the stale guard at launch
    expect(resolveMemoryModelRegistry(ctx)).toBeUndefined()

    // and: a foreign getter failure is a real failure, not a retirement
    const broken = { get modelRegistry(): never { throw new Error("disk full") } }
    expect(() => resolveMemoryModelRegistry(broken)).toThrow("disk full")
  })
})
