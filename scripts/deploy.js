const { ethers } = require("hardhat");

async function main() {
  // Check if we should reuse existing MockUSD
  const existingToken = process.env.REUSE_MOCKUSD;
  let tokenAddr;

  if (existingToken) {
    tokenAddr = existingToken;
    console.log(`Reusing existing MockUSD at: ${tokenAddr}`);
  } else {
    // Deploy new MockUSD token
    const tokenFactory = await ethers.getContractFactory("MockUSD");
    const token = await tokenFactory.deploy();
    await token.waitForDeployment();
    tokenAddr = await token.getAddress();
    console.log(`MockUSD deployed to: ${tokenAddr}`);
  }

  // Deploy RocqMarketplace with token address and platform wallet
  const [deployer] = await ethers.getSigners();
  const platformWallet = deployer.address;
  const mpFactory = await ethers.getContractFactory("RocqMarketplace");
  const marketplace = await mpFactory.deploy(tokenAddr, platformWallet);
  await marketplace.waitForDeployment();
  const mpAddr = await marketplace.getAddress();
  console.log(`RocqMarketplace deployed to: ${mpAddr}`);
  console.log(`Platform wallet: ${platformWallet}`);

  console.log("\nAdd to .env.local:");
  console.log(`NEXT_PUBLIC_MOCKUSD_ADDRESS=${tokenAddr}`);
  console.log(`NEXT_PUBLIC_MARKETPLACE_ADDRESS=${mpAddr}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
