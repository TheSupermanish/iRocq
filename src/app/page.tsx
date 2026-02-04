"use client";

import Link from "next/link";

export default function Home() {
  return (
    <div className="min-h-[calc(100vh-4rem)]">
      {/* Hero */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-16">
        <div className="text-center max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-medium mb-6">
            Powered by iExec Confidential Computing
          </div>
          <h1 className="text-5xl sm:text-6xl font-bold tracking-tight mb-6">
            Invoice Factoring,
            <br />
            <span className="text-primary">Fully Confidential</span>
          </h1>
          <p className="text-lg text-text-muted mb-10 leading-relaxed max-w-2xl mx-auto">
            Tokenize your unpaid invoices as RWAs without exposing client names,
            amounts, or terms. TEE-based risk scoring keeps your business data
            private while unlocking DeFi liquidity.
          </p>
          <div className="flex gap-4 justify-center">
            <Link href="/dashboard" className="primary">
              Start Factoring
            </Link>
            <Link href="/marketplace" className="secondary">
              Browse Marketplace
            </Link>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <h2 className="text-2xl font-bold text-center mb-12">How It Works</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="card text-center">
            <div className="w-12 h-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center text-xl font-bold mx-auto mb-4">
              1
            </div>
            <h3 className="text-lg font-semibold mb-2">Protect</h3>
            <p className="text-text-muted text-sm leading-relaxed">
              Upload your invoice details. They&apos;re encrypted client-side
              via iExec DataProtector and stored as a protected dataset NFT.
            </p>
          </div>
          <div className="card text-center">
            <div className="w-12 h-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center text-xl font-bold mx-auto mb-4">
              2
            </div>
            <h3 className="text-lg font-semibold mb-2">Score</h3>
            <p className="text-text-muted text-sm leading-relaxed">
              A TEE-based iApp processes your encrypted invoice inside a secure
              enclave. It outputs a risk tier without exposing raw data.
            </p>
          </div>
          <div className="card text-center">
            <div className="w-12 h-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center text-xl font-bold mx-auto mb-4">
              3
            </div>
            <h3 className="text-lg font-semibold mb-2">Fund</h3>
            <p className="text-text-muted text-sm leading-relaxed">
              Liquidity providers browse anonymized invoices by risk tier and
              fund them. You get cash now, they earn yield at maturity.
            </p>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="card">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            <div className="text-center">
              <p className="text-3xl font-bold text-primary">$3T+</p>
              <p className="text-text-muted text-sm mt-1">
                Global Factoring Market
              </p>
            </div>
            <div className="text-center">
              <p className="text-3xl font-bold text-accent">100%</p>
              <p className="text-text-muted text-sm mt-1">
                Data Stays Private
              </p>
            </div>
            <div className="text-center">
              <p className="text-3xl font-bold text-risk-a">TEE</p>
              <p className="text-text-muted text-sm mt-1">
                Verified Computation
              </p>
            </div>
            <div className="text-center">
              <p className="text-3xl font-bold text-text">Arbitrum</p>
              <p className="text-text-muted text-sm mt-1">Low-Cost Settlement</p>
            </div>
          </div>
        </div>
      </section>

      {/* Why Privacy */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <h2 className="text-2xl font-bold text-center mb-4">
          Why Confidential Factoring?
        </h2>
        <p className="text-text-muted text-center mb-12 max-w-2xl mx-auto">
          Existing on-chain factoring exposes everything. Rocq fixes that.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="card">
            <h3 className="font-semibold mb-2 text-risk-c">
              Without Rocq
            </h3>
            <ul className="text-text-muted text-sm space-y-2">
              <li>Client names visible on-chain to competitors</li>
              <li>Revenue and payment terms publicly exposed</li>
              <li>Discount rates signal financial desperation</li>
              <li>Customer relationships at risk from third-party collectors</li>
            </ul>
          </div>
          <div className="card border-primary/30">
            <h3 className="font-semibold mb-2 text-risk-a">
              With Rocq
            </h3>
            <ul className="text-text-muted text-sm space-y-2">
              <li>Invoice data encrypted, never leaves TEE</li>
              <li>Buyers see only risk tier and amount bracket</li>
              <li>Verifiable scoring without data exposure</li>
              <li>You control who can access your data</li>
            </ul>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-8 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex justify-between items-center">
          <p className="text-text-muted text-sm">
            rocq<span className="text-primary">.xyz</span> &mdash; Built for
            Hack4Privacy by iExec x 50Partners
          </p>
          <div className="flex gap-4">
            <a
              href="https://docs.iex.ec/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-text-muted text-sm hover:text-text transition-colors"
            >
              iExec Docs
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
