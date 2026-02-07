"use client";

import Link from "next/link";
import Image from "next/image";

export default function Home() {
  return (
    <div className="min-h-[calc(100vh-4rem)]">
      {/* Hero - Split Layout */}
      <section className="pt-20 pb-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div className="space-y-8">
            <h1 className="text-5xl md:text-7xl font-semibold tracking-tight leading-[1.1]">
              Invoice factoring,
              <br />
              <span className="text-slate-400">fully confidential.</span>
            </h1>
            <div className="space-y-5 text-xl text-text-muted font-light max-w-lg">
              <p>
                Unlock working capital from unpaid invoices without exposing
                client names, amounts, or terms.
              </p>
              <p>
                TEE-scored risk tiers, on-chain settlement, and
                privacy-preserving factoring on Arbitrum.
              </p>
            </div>
            <Link
              href="/dashboard"
              className="group inline-flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-text px-6 py-3 rounded-full font-medium transition-all"
            >
              Start factoring
              <svg
                className="w-4 h-4 transition-transform group-hover:translate-x-1"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 5l7 7-7 7"
                />
              </svg>
            </Link>
          </div>

          <div className="space-y-4">
            <div className="flex items-center gap-2 mb-4 bg-slate-100 px-4 py-2 rounded-xl w-fit">
              <div className="w-2 h-2 rounded-full bg-risk-a animate-pulse" />
              <span className="text-sm font-medium text-text-muted">
                Market opportunity
              </span>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-slate-50 p-6 rounded-3xl space-y-8 min-h-[180px] flex flex-col justify-between">
                <span className="text-text-muted font-medium">
                  MSME finance gap
                </span>
                <span className="text-4xl md:text-5xl font-medium">$5.7T</span>
              </div>
              <div className="bg-slate-50 p-6 rounded-3xl space-y-8 min-h-[180px] flex flex-col justify-between">
                <span className="text-text-muted font-medium">
                  Global factoring market
                </span>
                <span className="text-4xl md:text-5xl font-medium">
                  $3.46T
                </span>
              </div>
              <div className="bg-slate-50 p-6 rounded-3xl space-y-8 min-h-[180px] flex flex-col justify-between">
                <span className="text-text-muted font-medium">
                  Invoice fraud rate
                </span>
                <span className="text-4xl md:text-5xl font-medium">44%</span>
              </div>
              <div className="bg-emerald-50 p-6 rounded-3xl space-y-8 min-h-[180px] flex flex-col justify-between">
                <span className="text-emerald-700 font-medium">
                  Data encrypted
                </span>
                <span className="text-4xl md:text-5xl font-medium text-emerald-600">
                  100%
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Cards */}
      <section className="px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto pb-24">
        <h2 className="text-3xl md:text-5xl font-medium mb-10 tracking-tight">
          Built for private invoice factoring
        </h2>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Privacy Card */}
          <div className="relative overflow-hidden rounded-3xl bg-blue-50 border border-blue-100 p-8 md:p-12 min-h-[550px] flex flex-col">
            <div className="flex items-center gap-2 text-blue-600 mb-6">
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                />
              </svg>
              <span className="font-medium">Privacy by Default</span>
            </div>
            <h3 className="text-3xl md:text-4xl font-medium text-blue-900 mb-4">
              Encrypt. Score. List.
            </h3>
            <p className="text-blue-800/80 text-lg mb-8 max-w-md">
              Invoice data is AES-256 encrypted in your browser. A TEE scores it
              inside Intel SGX. Funders only ever see anonymized risk metadata.
            </p>
            <Link
              href="/dashboard"
              className="w-fit bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-full font-medium transition-colors flex items-center gap-2 mb-10"
            >
              Protect an invoice
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 5l7 7-7 7"
                />
              </svg>
            </Link>

            <div className="mt-auto space-y-3">
              {[
                {
                  tier: "A",
                  tierColor: "bg-blue-100 text-blue-600",
                  bracket: "$10k–50k bracket",
                  maturity: "30-day",
                },
                {
                  tier: "B",
                  tierColor: "bg-amber-100 text-amber-600",
                  bracket: "$50k–100k bracket",
                  maturity: "60-day",
                },
                {
                  tier: "A",
                  tierColor: "bg-emerald-100 text-emerald-600",
                  bracket: "$100k–500k bracket",
                  maturity: "90-day",
                },
              ].map(({ tier, tierColor, bracket, maturity }, i) => (
                <div
                  key={i}
                  className="bg-white/60 backdrop-blur-sm p-4 rounded-2xl flex items-center justify-between border border-blue-100"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-8 h-8 rounded-full ${tierColor} flex items-center justify-center text-xs font-bold`}
                    >
                      {tier}
                    </div>
                    <div>
                      <span className="font-medium block text-slate-900">
                        Risk Tier {tier}
                      </span>
                      <span className="text-xs text-slate-500">{bracket}</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="block font-medium text-slate-900">
                      {maturity}
                    </span>
                    <span className="text-xs text-emerald-600">Maturity</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Marketplace Card */}
          <div className="relative overflow-hidden rounded-3xl bg-indigo-50 border border-indigo-100 p-8 md:p-12 min-h-[550px] flex flex-col">
            <div className="flex items-center gap-2 text-indigo-600 mb-6">
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 100 4 2 2 0 000-4z"
                />
              </svg>
              <span className="font-medium">Marketplace</span>
            </div>
            <h3 className="text-3xl md:text-4xl font-medium text-indigo-900 mb-4">
              Fund. Earn. Repeat.
            </h3>
            <p className="text-indigo-800/80 text-lg mb-8 max-w-md">
              Browse anonymized invoices, check seller reputation scores, and
              fund real-world assets with stablecoin. Earn the discount spread at
              maturity.
            </p>
            <Link
              href="/marketplace"
              className="w-fit bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-full font-medium transition-colors flex items-center gap-2 mb-10"
            >
              Browse marketplace
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 5l7 7-7 7"
                />
              </svg>
            </Link>

            <div className="mt-auto space-y-3">
              {[
                {
                  label: "Score the invoice, not the business",
                  detail:
                    "TEE evaluates invoice quality — amount, terms, maturity — not your credit history",
                },
                {
                  label: "Seller reputation on-chain",
                  detail:
                    "Track total listed, funded, settled, and defaulted — all transparent",
                },
                {
                  label: "Stablecoin settlement",
                  detail:
                    "Fund with mUSDC, earn the discount at maturity, collateral-backed",
                },
              ].map(({ label, detail }) => (
                <div
                  key={label}
                  className="bg-white/60 backdrop-blur-sm p-4 rounded-2xl border border-indigo-100"
                >
                  <span className="font-medium block text-slate-900 text-sm">
                    {label}
                  </span>
                  <span className="text-xs text-slate-500">{detail}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom feature cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
          <div className="rounded-3xl bg-emerald-50 border border-emerald-100 min-h-[350px] p-8 md:p-12 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 text-emerald-600 mb-4">
                <svg
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M13 10V3L4 14h7v7l9-11h-7z"
                  />
                </svg>
                <span className="font-bold text-sm tracking-wide">
                  Settlement
                </span>
              </div>
              <h3 className="text-3xl font-medium text-emerald-900 mb-3">
                Transparent on-chain flows.
              </h3>
              <p className="text-emerald-800/70">
                Every fund flow is an ERC-20 transfer on Arbitrum. Fund, settle,
                cancel, or claim default — all auditable on Arbiscan.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 mt-8">
              <span className="bg-emerald-600 text-white px-3 py-1.5 rounded-lg text-xs font-semibold">
                ERC-20
              </span>
              <span className="bg-emerald-500 text-white px-3 py-1.5 rounded-lg text-xs font-semibold">
                Arbitrum
              </span>
              <span className="bg-emerald-400 text-white px-3 py-1.5 rounded-lg text-xs font-semibold">
                Auditable
              </span>
            </div>
          </div>

          <div className="rounded-3xl bg-amber-50 border border-amber-100 min-h-[350px] p-8 md:p-12 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 text-amber-600 mb-4">
                <svg
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
                  />
                </svg>
                <span className="font-bold text-sm tracking-wide">
                  Anti-Fraud
                </span>
              </div>
              <h3 className="text-3xl font-medium text-amber-900 mb-3">
                One invoice, one NFT.
              </h3>
              <p className="text-amber-800/70">
                Each invoice becomes a unique on-chain DataProtector NFT.
                Physically impossible to sell the same invoice twice.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 mt-8">
              <span className="bg-amber-600 text-white px-3 py-1.5 rounded-lg text-xs font-semibold">
                DataProtector
              </span>
              <span className="bg-amber-500 text-white px-3 py-1.5 rounded-lg text-xs font-semibold">
                NFT
              </span>
            </div>
          </div>

          <div className="rounded-3xl bg-orange-50 border border-orange-100 min-h-[350px] p-8 md:p-12 flex flex-col">
            <div>
              <div className="flex items-center gap-2 text-orange-600 mb-4">
                <svg
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"
                  />
                </svg>
                <span className="font-bold text-sm tracking-wide">
                  Peer-to-Peer
                </span>
              </div>
              <h3 className="text-3xl font-medium text-orange-900 mb-3">
                No middlemen. Your terms.
              </h3>
              <p className="text-orange-800/70 mb-6">
                Seller lists, funder funds, smart contract settles. No factor
                company taking 1-5%. Only the discount you set.
              </p>
            </div>
            <div className="mt-auto">
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 bg-white/60 hover:bg-white text-orange-900 px-5 py-2.5 rounded-full font-medium transition-colors text-sm border border-orange-200"
              >
                Set your discount
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 5l7 7-7 7"
                  />
                </svg>
              </Link>
            </div>
          </div>

          <div className="rounded-3xl bg-violet-50 border border-violet-100 min-h-[350px] p-8 md:p-12 flex flex-col">
            <div>
              <div className="flex items-center gap-2 text-violet-600 mb-4">
                <svg
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z"
                  />
                </svg>
                <span className="font-bold text-sm tracking-wide">
                  Reputation
                </span>
              </div>
              <h3 className="text-3xl font-medium text-violet-900 mb-3">
                Skin in the game.
              </h3>
              <p className="text-violet-800/70 mb-6">
                Sellers stake mUSDC as registration deposit. Default on a funded
                invoice? Deposit gets slashed. On-chain reputation tracks
                history.
              </p>
            </div>
            <div className="mt-auto">
              <Link
                href="/verify"
                className="inline-flex items-center gap-2 bg-white/60 hover:bg-white text-violet-900 px-5 py-2.5 rounded-full font-medium transition-colors text-sm border border-violet-200"
              >
                Check reputation
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 5l7 7-7 7"
                  />
                </svg>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto pb-24">
        <h2 className="text-3xl md:text-5xl font-medium mb-12 tracking-tight border-b border-border pb-8">
          How it works
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {[
            {
              step: 1,
              title: "Register",
              desc: "Connect wallet and stake mUSDC as seller deposit. Optionally verify identity via bank link.",
              color: "bg-slate-900",
            },
            {
              step: 2,
              title: "Protect",
              desc: "Invoice data is AES-256 encrypted in your browser and stored as a DataProtector NFT on-chain.",
              color: "bg-primary",
            },
            {
              step: 3,
              title: "Score",
              desc: "TEE iApp decrypts inside Intel SGX, computes risk tier (A/B/C). Raw data never leaves the enclave.",
              color: "bg-accent",
            },
            {
              step: 4,
              title: "List",
              desc: "Set your ask amount and discount. Marketplace shows only risk tier, amount bracket, and maturity.",
              color: "bg-risk-a",
            },
            {
              step: 5,
              title: "Fund",
              desc: "Funder reviews anonymized metadata, checks seller reputation, and sends mUSDC via smart contract.",
              color: "bg-risk-b",
            },
            {
              step: 6,
              title: "Settle",
              desc: "Seller repays funder in mUSDC at maturity. On default, funder claims seller's staked deposit.",
              color: "bg-primary",
            },
          ].map(({ step, title, desc, color }) => (
            <div
              key={step}
              className="bg-white border border-border rounded-3xl p-6"
            >
              <div className="flex items-center gap-3 mb-4">
                <div
                  className={`w-9 h-9 rounded-full ${color} flex items-center justify-center text-sm font-bold text-white`}
                >
                  {step}
                </div>
                <h3 className="text-lg font-semibold text-text">{title}</h3>
              </div>
              <p className="text-text-muted leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Explore Section */}
      <section className="px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto pb-24">
        <h2 className="text-3xl md:text-5xl font-medium mb-12 tracking-tight border-b border-border pb-8">
          Explore iRocq
        </h2>
        <div className="flex flex-col">
          {[
            {
              icon: "M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2",
              title: "Create",
              desc: "Create, protect, score, and list invoices from a single view",
              href: "/dashboard",
            },
            {
              icon: "M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 100 4 2 2 0 000-4z",
              title: "Marketplace",
              desc: "Browse anonymized listings, check seller reputation, and fund invoices",
              href: "/marketplace",
            },
            {
              icon: "M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z",
              title: "Verify",
              desc: "Look up any invoice's on-chain status, risk tier, and seller history",
              href: "/verify",
            },
          ].map(({ icon, title, desc, href }, index, arr) => (
            <Link
              key={title}
              href={href}
              className={`group flex items-center py-8 ${
                index < arr.length - 1 ? "border-b border-border" : ""
              } hover:bg-slate-50 transition-colors px-4 -mx-4 rounded-xl`}
            >
              <div className="mr-8 text-text-muted">
                <svg
                  className="w-7 h-7"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d={icon}
                  />
                </svg>
              </div>
              <div className="flex-1 md:flex md:items-center">
                <h3 className="text-2xl font-medium text-text min-w-[200px] mb-2 md:mb-0">
                  {title}
                </h3>
                <p className="text-text-muted text-lg">{desc}</p>
              </div>
              <svg
                className="w-6 h-6 text-text-muted group-hover:text-text transition-colors transform group-hover:translate-x-1 group-hover:-translate-y-1 shrink-0"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M7 17L17 7M17 7H7M17 7v10"
                />
              </svg>
            </Link>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border pt-16 pb-8 px-4 sm:px-6 lg:px-8 bg-white">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-8 mb-16">
            <div className="col-span-2 space-y-4">
              <div className="flex items-center gap-2">
                <Image src="/rocq-logo.png" alt="iRocq" width={28} height={28} className="rounded-lg" />
                <span className="font-bold text-xl text-text">iRocq</span>
              </div>
              <p className="text-text-muted text-sm max-w-xs">
                Confidential invoice factoring powered by iExec DataProtector
                and Arbitrum.
              </p>
            </div>
            <div>
              <h4 className="font-medium text-text mb-4">Platform</h4>
              <ul className="space-y-3 text-sm text-text-muted">
                <li>
                  <Link
                    href="/dashboard"
                    className="hover:text-primary transition-colors"
                  >
                    Create
                  </Link>
                </li>
                <li>
                  <Link
                    href="/marketplace"
                    className="hover:text-primary transition-colors"
                  >
                    Marketplace
                  </Link>
                </li>
                <li>
                  <Link
                    href="/verify"
                    className="hover:text-primary transition-colors"
                  >
                    Verify
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="font-medium text-text mb-4">Protocol</h4>
              <ul className="space-y-3 text-sm text-text-muted">
                <li>
                  <a
                    href="https://docs.iex.ec/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-primary transition-colors"
                  >
                    iExec Docs
                  </a>
                </li>
                <li>
                  <a
                    href="https://docs.iex.ec/references/dataProtector"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-primary transition-colors"
                  >
                    DataProtector
                  </a>
                </li>
                <li>
                  <a
                    href="https://sepolia.arbiscan.io/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-primary transition-colors"
                  >
                    Arbiscan
                  </a>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="font-medium text-text mb-4">Built with</h4>
              <ul className="space-y-3 text-sm text-text-muted">
                <li>iExec DataProtector</li>
                <li>Intel SGX</li>
                <li>Arbitrum Sepolia</li>
                <li>Next.js 15</li>
              </ul>
            </div>
          </div>
          <div className="border-t border-border pt-8 flex flex-col md:flex-row justify-between items-start md:items-center text-xs text-text-muted gap-4">
            <span>
              &copy; 2026 iRocq &mdash; Confidential invoice factoring on
              Arbitrum
            </span>
            <div className="flex gap-6">
              <a
                href="https://docs.iex.ec/"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-text transition-colors"
              >
                Documentation
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
