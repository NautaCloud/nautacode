import { afterEach, describe, expect, test } from "bun:test"
import { Secrets } from "./secrets.js"
import { Transfer } from "./transfer.js"

// NC-027. Every credential below is fake and assembled at runtime so no real-looking key sits in the source.

const alnum = (length: number, seed = "aB3xK9") => seed.repeat(Math.ceil(length / seed.length)).slice(0, length)
const fake = {
  aws: "AK" + "IA" + "IOSFODNN7EXAMPLE",
  github: "gh" + "p_" + alnum(36),
  githubPat: "github" + "_pat_" + alnum(40),
  slack: "xo" + "xb-" + "1234567890-" + alnum(20),
  google: "AI" + "za" + alnum(35, "Zy7_-"),
  anthropic: "sk" + "-ant-" + "api03-" + alnum(40, "Qw8_-"),
  openaiProject: "sk" + "-proj-" + alnum(40, "Lm4_-"),
  openai: "sk" + "-" + alnum(48),
  stripe: "sk" + "_live_" + alnum(24),
  gitlab: "glp" + "at-" + alnum(26, "Rt5_-"),
  npm: "np" + "m_" + alnum(36),
  jwt: ["eyJ" + alnum(20), "eyJ" + alnum(20), alnum(20)].join("."),
  privateKey: ["-----BEGIN RSA PRIVATE" + " KEY-----", alnum(60), alnum(60), "-----END RSA PRIVATE" + " KEY-----"].join("\n"),
}

describe("detectors", () => {
  test.each([
    ["aws-access-key", fake.aws],
    ["github-token", fake.github],
    ["github-token", fake.githubPat],
    ["slack-token", fake.slack],
    ["google-api-key", fake.google],
    ["anthropic-key", fake.anthropic],
    ["openai-key", fake.openaiProject],
    ["openai-key", fake.openai],
    ["stripe-key", fake.stripe],
    ["gitlab-token", fake.gitlab],
    ["npm-token", fake.npm],
    ["jwt", fake.jwt],
    ["private-key", fake.privateKey],
  ])("redacts a %s", (kind, secret) => {
    const result = Secrets.redactText(`before ${secret} after`)
    expect(result.text).toBe(`before [REDACTED:${kind}] after`)
    expect(result.found).toEqual({ [kind]: 1 })
  })

  test("redacts every occurrence and counts each", () => {
    const result = Secrets.redactText(`${fake.aws} and ${fake.aws} and ${fake.github}`)
    expect(result.text).not.toContain(fake.aws)
    expect(result.found).toEqual({ "aws-access-key": 2, "github-token": 1 })
    expect(Secrets.count(result.found)).toBe(3)
  })

  test("a private key block is removed whole, across lines, keeping the text around it", () => {
    const result = Secrets.redactText(`key:\n${fake.privateKey}\nend`)
    expect(result.text).toBe("key:\n[REDACTED:private-key]\nend")
  })

  test("does not touch ordinary code, hashes, ids or near misses", () => {
    const innocent = [
      "pip install scikit-learn sk-learn",
      "const name = 'sk-kitchen-sink-very-long-helper-name-for-tests'",
      "commit 3b75eadd81d7a1c9f0e2b4c6d8e0f1a2b3c4d5e6",
      "id: 550e8400-e29b-41d4-a716-446655440000",
      "AKIA in lowercase: akiaiosfodnn7example",
      "ghp_short",
      "glpat-short and npm_short and npm_" + alnum(20),
      "xoxb-",
      "eyJhbGciOiJIUzI1NiJ9 is only the header of a token",
      "data:image/png;base64," + alnum(200, "iVBORw0KGgo"),
      "password = hunter2 and token = tokenizer.encode(value)",
      "-----BEGIN CERTIFICATE-----\nMIIB\n-----END CERTIFICATE-----",
    ]
    for (const text of innocent) expect(Secrets.redactText(text)).toEqual({ text, found: {} })
  })

  test("a matching pattern keeps working when used again (no stale regex state)", () => {
    for (let i = 0; i < 3; i++) expect(Secrets.redactText(fake.aws).text).toBe("[REDACTED:aws-access-key]")
  })
})

describe("redactValue", () => {
  test("redacts strings anywhere in a JSON value and leaves keys and other values alone", () => {
    const input = { [fake.aws]: 1, a: [fake.github, 2, { b: fake.openai, c: null, d: true }], n: 7 }
    const { value, found } = Secrets.redactValue(input)
    expect(value).toEqual({
      [fake.aws]: 1,
      a: ["[REDACTED:github-token]", 2, { b: "[REDACTED:openai-key]", c: null, d: true }],
      n: 7,
    })
    expect(found).toEqual({ "github-token": 1, "openai-key": 1 })
  })

  test("returns the same object when there is nothing to hide", () => {
    const input = { a: ["x", { b: "y" }] }
    expect(Secrets.redactValue(input).value).toBe(input)
  })
})

describe("redactBody", () => {
  test("keeps JSON valid and hides the secret inside a message", () => {
    const body = JSON.stringify({ model: "m", messages: [{ role: "user", content: [{ type: "text", text: `my key is ${fake.stripe}` }] }] })
    const result = Secrets.redactBody(body)
    expect(JSON.parse(result.body).messages[0].content[0].text).toBe("my key is [REDACTED:stripe-key]")
    expect(result.body).not.toContain(fake.stripe)
  })

  test("returns a body with nothing to hide byte for byte", () => {
    const body = '{"a":  "spaced",  "b":[1, 2]}'
    expect(Secrets.redactBody(body).body).toBe(body)
  })

  test("treats a body that is not JSON as plain text", () => {
    expect(Secrets.redactBody(`token=${fake.github}`).body).toBe("token=[REDACTED:github-token]")
  })
})

describe("wrap", () => {
  let server: ReturnType<typeof Bun.serve> | undefined
  afterEach(() => server?.stop(true))

  const run = async (init: RequestInit, onRedacted?: Secrets.Options["onRedacted"]) => {
    const seen: string[] = []
    server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      async fetch(request) {
        seen.push(await request.text())
        return new Response("ok")
      },
    })
    const wrapped = Secrets.wrap(fetch as never, { onRedacted })
    await wrapped(`http://127.0.0.1:${server.port}/v1`, init)
    return seen
  }

  const withSession = { [Transfer.SESSION_HEADER]: "ses_1" }

  test("hides a secret in a model request body and tells the counter", async () => {
    const heard: Array<{ session?: string; found: Secrets.Found }> = []
    const body = JSON.stringify({ text: `use ${fake.aws}` })
    const seen = await run({ method: "POST", body, headers: withSession }, (info) => heard.push(info))
    expect(seen).toEqual([JSON.stringify({ text: "use [REDACTED:aws-access-key]" })])
    expect(heard).toEqual([{ host: expect.any(String), session: "ses_1", found: { "aws-access-key": 1 } }] as never)
  })

  test("handles a byte body as well as a string", async () => {
    const seen = await run({ method: "POST", body: new TextEncoder().encode(JSON.stringify({ t: fake.github })), headers: withSession })
    expect(seen).toEqual([JSON.stringify({ t: "[REDACTED:github-token]" })])
  })

  test("leaves requests without the session header alone, even if they contain a secret", async () => {
    const body = JSON.stringify({ t: fake.aws })
    expect(await run({ method: "POST", body })).toEqual([body])
  })

  test("sends a model request with nothing to hide exactly as it was", async () => {
    const body = '{"t":  "plain"}'
    expect(await run({ method: "POST", body, headers: withSession })).toEqual([body])
  })

  test("calls fetch once, and a throwing counter does not undo the redaction", async () => {
    const seen = await run({ method: "POST", body: JSON.stringify({ t: fake.aws }), headers: withSession }, () => {
      throw new Error("counter bug")
    })
    expect(seen).toHaveLength(1)
    expect(seen[0]).not.toContain(fake.aws)
  })

  test("a redaction failure stops the request instead of sending it unredacted", async () => {
    let called = 0
    const wrapped = Secrets.wrap((async () => {
      called++
      return new Response("ok")
    }) as never)
    // Headers that cannot be read make the session check throw inside redaction.
    await expect(wrapped("http://127.0.0.1:1/", { method: "POST", body: JSON.stringify({ t: fake.aws }), headers: 5 as never })).rejects.toThrow(
      "could not hide secrets",
    )
    expect(called).toBe(0)
  })
})

describe("enabled", () => {
  test("is off unless NAUTACODE_REDACT_SECRETS is truthy", () => {
    expect(Secrets.enabled({})).toBe(false)
    expect(Secrets.enabled({ NAUTACODE_REDACT_SECRETS: "0" })).toBe(false)
    expect(Secrets.enabled({ NAUTACODE_REDACT_SECRETS: "no" })).toBe(false)
    for (const value of ["1", "true", "TRUE", " yes ", "on"]) expect(Secrets.enabled({ NAUTACODE_REDACT_SECRETS: value })).toBe(true)
  })
})

describe("the global fetch", () => {
  test("hides secrets in model requests when NAUTACODE_REDACT_SECRETS is set, and not otherwise", async () => {
    const { Effect } = await import("effect")
    const { FetchHttpClient } = await import("effect/http")
    const { fetchLayer } = await import("./effect/app-node-platform.js")
    const seen: string[] = []
    const base = (async (_input: unknown, init?: RequestInit) => {
      seen.push(String(init?.body))
      return new Response("ok")
    }) as never
    const call = (flag: string | undefined) => {
      const before = process.env.NAUTACODE_REDACT_SECRETS
      if (flag === undefined) delete process.env.NAUTACODE_REDACT_SECRETS
      else process.env.NAUTACODE_REDACT_SECRETS = flag
      return Effect.runPromise(
        Effect.gen(function* () {
          const f = yield* FetchHttpClient.Fetch
          return f
        }).pipe(Effect.provide(fetchLayer(base))),
      )
        .then((f) =>
          f("http://127.0.0.1:1/v1", {
            method: "POST",
            body: JSON.stringify({ t: fake.aws }),
            headers: { [Transfer.SESSION_HEADER]: "ses_global" },
          }),
        )
        .finally(() => {
          if (before === undefined) delete process.env.NAUTACODE_REDACT_SECRETS
          else process.env.NAUTACODE_REDACT_SECRETS = before
        })
    }
    await call(undefined)
    await call("1")
    expect(seen[0]).toContain(fake.aws)
    expect(seen[1]).not.toContain(fake.aws)
    expect(seen[1]).toContain("[REDACTED:aws-access-key]")
    // The meter heard about it, for this session.
    expect(Transfer.meter.bySession().get("ses_global")?.redacted).toBe(1)
  })

  test("NAUTACODE_REDACT_SKIP turns off the kinds named, ignores unknown names and leaves the rest on", () => {
    expect([...Secrets.skippedKinds({})]).toEqual([])
    expect([...Secrets.skippedKinds({ NAUTACODE_REDACT_SKIP: " JWT , openai-key,nonsense,," })].sort()).toEqual(["jwt", "openai-key"])
    const text = `a ${fake.aws} b ${fake.github}`
    const skipped = Secrets.redactText(text, new Set(["aws-access-key"]))
    expect(skipped.text).toContain(fake.aws)
    expect(skipped.text).toContain("[REDACTED:github-token]")
    expect(skipped.found).toEqual({ "github-token": 1 })
    // Through the environment, for the whole request body.
    const before = process.env.NAUTACODE_REDACT_SKIP
    process.env.NAUTACODE_REDACT_SKIP = "aws-access-key"
    try {
      const body = Secrets.redactBody(JSON.stringify({ t: fake.aws, u: fake.github }))
      expect(body.body).toContain(fake.aws)
      expect(body.body).toContain("[REDACTED:github-token]")
    } finally {
      if (before === undefined) delete process.env.NAUTACODE_REDACT_SKIP
      else process.env.NAUTACODE_REDACT_SKIP = before
    }
  })
})
