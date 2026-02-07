# Feedback on iExec Tools

This is our experience building iRocq (confidential invoice factoring on Arbitrum Sepolia) during Hack4Privacy. We used DataProtector, the iApp Generator, and the iExec SDK.

## The good stuff

`protectData()` just works. You pass in JSON, get back an on-chain NFT with encrypted data. That's it. The access control (`grantAccess` with authorized app, user, volume) was exactly what we needed — our seller grants the scoring iApp access, and later can grant the funder access after funding. The whole encrypt-process-reveal flow made sense from day one.

The iApp Generator was great for getting started. `iapp init`, pick Python, write the scoring logic, `iapp test` with Docker — we had a working TEE app locally pretty fast. Deploying to Arbitrum Sepolia with `iapp deploy` also went smoothly. Having Python as the default template was the right call for our use case (financial risk scoring).

Arbitrum support was a big deal for us. Our marketplace contract, mUSDC stablecoin, and DataProtector NFTs all live on the same chain. No bridging, no multi-chain headaches. This simplified the entire architecture.

The explorer at explorer.iex.ec was really helpful for debugging — checking protected data details, task status, and access grants without having to write extra code.

We started from the Next.js starter which saved a lot of setup time. Having a working template with DataProtector already wired up meant we could focus on our actual app logic instead of fighting with configuration.

## Where we got stuck

**SDK v2 API mismatch with docs.** We tried importing `IExecDataProtectorCore` like the docs showed, but the actual package only exports `IExecDataProtector`. Method names were different too — `getProtectedData` is actually `fetchProtectedData`, `getGrantedAccess` is `fetchGrantedAccess`. We ended up relying on TypeScript IntelliSense to find the real API. Also `processProtectedData` returns a plain string (the taskId), not `{ taskId: string }` like we expected. Small thing but cost us time.

**Next.js prerendering crashes.** Both `@iexec/dataprotector` and `iexec` pull in Node.js modules (ipfs-utils, kubo-rpc-client) that break during Next.js static generation. We had to use `type` imports for all types and dynamic `await import()` inside useEffect for the actual classes. Would be nice if the docs mentioned this for Next.js users — it's a common framework and the fix isn't obvious.

**Borsh serialization in the iApp.** When protected data arrives in the iApp, it's Borsh-encoded fields packed in a zip. Figuring out the binary format (u32 length prefix for strings, f64 little-endian for floats, single byte for bools) took some digging through SDK source code. A short "how your data arrives" section in the iApp docs would save builders a lot of time.

**The `name` in `protectData()` is public.** We initially named our protected data things like `"Invoice - Acme Corp"` before realizing the name shows up in plaintext on the explorer. Switched to generic names after that. A small warning in the docs would prevent this — it's an easy mistake to make when you're building a privacy app.

**RLC deposit errors.** When `iexec.account.deposit()` fails because of insufficient balance, the error just says "Deposit amount exceed wallet balance" — doesn't tell you what your balance is or how much you need. We added our own `checkBalances` call before depositing to give users a better error message.

## Things that could be better

- A section in the iApp docs explaining the Borsh + zip data format with examples for each type (string, number, bool). We had to reverse-engineer it.
- Docs should mention the SSR/prerender issue for Next.js and Nuxt users, even just a note in the getting started guide.
- Keep the TypeScript types in sync with the docs. When the types say one thing and the docs say another, developers end up guessing.
- A heads-up in `protectData()` docs that the `name` field is stored on-chain in plaintext — don't put sensitive info in there.
- Clearer testnet faucet flow for getting RLC on Arbitrum Sepolia. We figured it out but it wasn't immediately obvious where to go.

## Overall

The core idea behind iExec — encrypt client-side, process in a TEE, reveal only what you choose — is genuinely powerful. It let us build something that wouldn't be possible with regular blockchain tooling: funders can evaluate invoice risk without ever seeing the invoice. That's a real privacy primitive.

The tooling works. The DX is solid for a v2 beta. Most of our friction was docs being out of sync with the actual SDK, which is fixable. We'd build on iExec again.

---

**Project:** iRocq
**Builder:** Beyond
**Chain:** Arbitrum Sepolia (421614)
**Tools:** DataProtector SDK v2, iApp Generator (Python), iExec SDK
**Hackathon:** Hack4Privacy (iExec x 50Partners)
