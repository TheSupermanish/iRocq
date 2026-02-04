import { IExec } from "iexec";
import { getSignerFromPrivateKey } from "iexec/utils";
import { readFileSync } from "fs";

const config = JSON.parse(readFileSync("./iapp.config.json", "utf-8"));
const APP_ADDRESS = "0x8BDA493aF230369eD36D29c17E9EB7ed171aCD55";

const signer = getSignerFromPrivateKey(
  "arbitrum-sepolia-testnet",
  config.walletPrivateKey
);
const iexec = new IExec({ ethProvider: signer });

console.log("Creating app order...");
const appOrder = await iexec.order.createApporder({
  app: APP_ADDRESS,
  appprice: 0,
  volume: 1000,
  tag: "0x0000000000000000000000000000000000000000000000000000000000000003",
});

console.log("Signing app order...");
const signedOrder = await iexec.order.signApporder(appOrder);

console.log("Publishing app order...");
const orderHash = await iexec.order.publishApporder(signedOrder);

console.log("Published app order:", orderHash);
