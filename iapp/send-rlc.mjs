import { IExec } from "iexec";
import { getSignerFromPrivateKey } from "iexec/utils";
import { readFileSync } from "fs";

const config = JSON.parse(readFileSync("./iapp.config.json", "utf-8"));
const TO = "0x20a0D75dEc02E96e2a1aDE2D8433D2C2BeA04F72";

const signer = getSignerFromPrivateKey(
  "arbitrum-sepolia-testnet",
  config.walletPrivateKey
);
const iexec = new IExec({ ethProvider: signer });
const from = await signer.getAddress();

// Check balances
const walletBal = await iexec.wallet.checkBalances(from);
const accountBal = await iexec.account.checkBalance(from);
console.log("Wallet RLC:", walletBal.nRLC.toString(), "nRLC");
console.log("Account stake:", accountBal.stake.toString(), "nRLC");
console.log("Account locked:", accountBal.locked.toString(), "nRLC");

// Withdraw from iExec account if wallet is low
const walletRLC = BigInt(walletBal.nRLC.toString());
const stake = BigInt(accountBal.stake.toString());
const locked = BigInt(accountBal.locked.toString());
const withdrawable = stake - locked;

if (walletRLC < 200000000n && withdrawable > 0n) {
  console.log(`Withdrawing ${withdrawable} nRLC from iExec account...`);
  await iexec.account.withdraw(withdrawable.toString());
}

// Re-check wallet balance after withdrawal
const updated = await iexec.wallet.checkBalances(from);
const available = BigInt(updated.nRLC.toString());
const sendAmount = available > 10000000n ? available - 10000000n : available; // keep a small reserve

if (sendAmount <= 0n) {
  console.log("No RLC available to send.");
  process.exit(1);
}

console.log(`Sending ${sendAmount} nRLC (${Number(sendAmount) / 1e9} RLC) to ${TO}...`);
const tx = await iexec.wallet.sendRLC(sendAmount.toString(), TO);
console.log("Sent! TX hash:", tx);
