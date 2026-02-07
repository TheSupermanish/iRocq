# Developer Feedback: iExec Tools

Honest feedback from building **iRocq** (Confidential Invoice Factoring) during the Hack4Privacy hackathon. We used **DataProtector**, **iApp Generator**, and the **iExec SDK** on **Arbitrum Sepolia**.

---

## What Worked Well

### DataProtector SDK
- **`protectData()` is genuinely easy** — encrypting arbitrary JSON and getting an on-chain NFT back in one call is excellent DX. We had invoice data encrypted and on-chain within an hour of first trying the SDK.
- **Schema is a great idea** — the Type metadata on the DataProtector explorer (e.g. `clientName: string`, `amount: string`) gives a clear structure without exposing values. Makes it easy to verify what data exists inside the protected dataset.
- **Access control model is solid** — `grantAccess()` with `authorizedApp`, `authorizedUser`, `pricePerAccess`, and `numberOfAccess` gives fine-grained control. We use it for granting our scoring iApp access, and it also enables post-funding "privacy flip" (seller grants funder access).

### iApp Generator
- **Scaffolding is fast** — `iapp init` + `iapp test` gets you from zero to a running TEE app in under 10 minutes. The Docker-based local testing is smooth.
- **Python template is practical** — for data science / financial modeling use cases, Python is the right default. Our risk scorer reads Borsh-serialized data and computes credit risk tiers.
- **`iapp run` works reliably** — deploying and running a task on Arbitrum Sepolia testnet works. The deal/task creation flow is predictable.

### Arbitrum Support
- **Huge improvement** — having DataProtector on Arbitrum Sepolia means our marketplace contracts, stablecoin, and DataProtector all live on the same chain. No bridging, no multi-chain complexity. This was a key enabler for our architecture.

### Explorer
- The DataProtector explorer at `explorer.iex.ec` is very useful for debugging. Being able to see the protected data details, deals, and access grants on a UI saved significant time.

---

## Pain Points

### DataProtector SDK v2 (nightly/beta)
- **API surface changed significantly** between docs and actual exports. We initially tried importing `IExecDataProtectorCore` (as shown in some docs), but the package only exports `IExecDataProtector` with a `.core` sub-object. Method names also changed: `getProtectedData` -> `fetchProtectedData`, `getGrantedAccess` -> `fetchGrantedAccess`. We had to read the actual TypeScript types to figure out the real API.
- **`processProtectedData` return type confusion** — docs suggest it returns `{ taskId: string }` but it actually returns a plain `string` (which is the taskId). Cost us debugging time.
- **SSR/prerender incompatibility** — both `@iexec/dataprotector` and `iexec` packages use Node.js-specific modules (ipfs-utils, kubo-rpc-client) that crash during Next.js static prerendering. We had to use dynamic `await import()` inside `useEffect` to work around this. A note in the docs for Next.js/Nuxt users would help.

### iExec Account / RLC Deposit Flow
- **The `iexec.account.deposit()` error message is cryptic** — when wallet RLC balance is insufficient, the error says "Deposit amount exceed wallet balance" without telling you your actual balance or what's needed. We had to add our own balance check (`iexec.wallet.checkBalances`) before deposit to give users a useful error.
- **Faucet flow for testnet RLC** — getting RLC on Arbitrum Sepolia for testing wasn't straightforward. A clearer faucet link in the docs (or auto-faucet for testnet) would reduce friction.

### Borsh Serialization Format
- **Underdocumented** — DataProtector serializes protected data fields with Borsh encoding and packs them into a zip. Understanding the binary format (u32 length-prefix for strings, f64 little-endian for floats, single byte for bools) required reading the SDK source code. A dedicated "How your iApp receives data" guide with format specs would be very helpful.

### Documentation Gaps
- **DataProtector + Next.js integration guide** — there's no official guide for the most popular React framework. SSR/prerender gotchas, dynamic imports, and provider setup should be documented.
- **Account balance/deposit lifecycle** — the relationship between wallet RLC, account stake, and locked balance isn't clearly explained. We initially got confused by the `checkBalance` response (what's stake vs locked vs available?).
- **processProtectedData task observation** — how to observe task status after submission (polling vs websockets vs events) could use a clearer example.

---

## Suggestions

1. **Publish a Next.js starter** with DataProtector already configured (dynamic imports, SSR-safe hooks). The current React starter works but doesn't cover Next.js specifics.

2. **Better error messages** in the SDK — include the actual balance values when deposit fails, include the expected method signature when a call fails, etc.

3. **TypeScript types alignment** — make sure the published TypeScript types match the actual runtime API. We relied on IntelliSense for the real API since the docs were sometimes out of date.

4. **Add a "Data Format" section to iApp docs** — explain exactly how protected data arrives in the iApp (Borsh serialization format, zip structure, field ordering).

5. **Testnet RLC auto-deposit** — for hackathon/testnet use, consider a small auto-faucet or a "first 10 tasks free" model so developers don't get blocked on token acquisition during prototyping.

6. **DataProtector NFT name privacy warning** — the `name` parameter in `protectData()` is stored on-chain in plaintext. We initially put client names in there (`"Invoice - Acme Corp"`) before realizing it was publicly visible on the explorer. A warning in the docs about not putting sensitive data in the name would prevent this common mistake.

---

## Overall

iExec's privacy tools genuinely enable use cases that aren't possible with standard blockchain tooling. Being able to encrypt data client-side, score it inside a TEE, and only reveal anonymized outputs — while keeping everything verifiable on-chain — is a powerful primitive.

The developer experience is good for a v2 beta. The main areas for improvement are documentation alignment with the actual SDK API, better error messages, and framework-specific integration guides (especially Next.js).

We'd use iExec DataProtector again for privacy-preserving applications. The core abstraction (encrypt -> TEE process -> selective reveal) maps cleanly to many real-world financial use cases beyond invoice factoring.

---

**Project:** iRocq - Confidential Invoice Factoring
**Team:** Beyond
**Chain:** Arbitrum Sepolia (421614)
**Tools used:** DataProtector SDK v2, iApp Generator (Python 3.13), iExec SDK
**Hackathon:** Hack4Privacy (iExec x 50Partners)
