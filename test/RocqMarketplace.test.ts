import { expect } from "chai";
import hre from "hardhat";
import { MockUSD, RocqMarketplace } from "../typechain-types";
import { SignerWithAddress } from "@nomicfoundation/hardhat-ethers/signers";

const { ethers } = hre;

describe("RocqMarketplace", function () {
  let token: MockUSD;
  let marketplace: RocqMarketplace;
  let admin: SignerWithAddress;
  let seller: SignerWithAddress;
  let funder: SignerWithAddress;
  let other: SignerWithAddress;

  const DECIMALS = 6;
  const parseUnits = (amount: string) => ethers.parseUnits(amount, DECIMALS);

  const MIN_DEPOSIT = parseUnits("100"); // 100 MUSD
  const DEPOSIT_AMOUNT = parseUnits("500"); // 500 MUSD

  // Sample listing parameters
  const protectedDataAddr = "0x1234567890123456789012345678901234567890";
  const riskTier = 1; // B
  const amountBracket = 2;
  const maturityDays = 30;
  const discountBps = 500; // 5%
  const askAmount = parseUnits("1000"); // 1000 MUSD

  async function registerSellerHelper(signer: SignerWithAddress, deposit = DEPOSIT_AMOUNT) {
    await token.mint(signer.address, deposit);
    await token.connect(signer).approve(await marketplace.getAddress(), deposit);
    await marketplace.connect(signer).registerSeller(deposit);
  }

  async function createListing(signer: SignerWithAddress, ask = askAmount) {
    return marketplace
      .connect(signer)
      .listInvoice(protectedDataAddr, riskTier, amountBracket, maturityDays, discountBps, ask);
  }

  beforeEach(async function () {
    [admin, seller, funder, other] = await ethers.getSigners();

    const TokenFactory = await ethers.getContractFactory("MockUSD");
    token = await TokenFactory.deploy();

    const MarketplaceFactory = await ethers.getContractFactory("RocqMarketplace");
    marketplace = await MarketplaceFactory.deploy(await token.getAddress());

    // Give funder tokens for funding
    await token.mint(funder.address, parseUnits("50000"));
    // Give seller extra tokens for repayment
    await token.mint(seller.address, parseUnits("50000"));
  });

  describe("Deployment", function () {
    it("should set the correct token address", async function () {
      expect(await marketplace.token()).to.equal(await token.getAddress());
    });

    it("should set deployer as admin", async function () {
      expect(await marketplace.admin()).to.equal(admin.address);
    });

    it("should have minimum deposit of 100 MUSD", async function () {
      expect(await marketplace.MIN_REGISTRATION_DEPOSIT()).to.equal(MIN_DEPOSIT);
    });
  });

  describe("Seller Registration", function () {
    it("should register a seller with deposit", async function () {
      await registerSellerHelper(seller);

      const profile = await marketplace.getSellerProfile(seller.address);
      expect(profile.deposit).to.equal(DEPOSIT_AMOUNT);
    });

    it("should emit SellerRegistered event", async function () {
      await token.mint(seller.address, DEPOSIT_AMOUNT);
      await token.connect(seller).approve(await marketplace.getAddress(), DEPOSIT_AMOUNT);

      await expect(marketplace.connect(seller).registerSeller(DEPOSIT_AMOUNT))
        .to.emit(marketplace, "SellerRegistered")
        .withArgs(seller.address, DEPOSIT_AMOUNT);
    });

    it("should revert if deposit too low", async function () {
      const lowDeposit = parseUnits("50");
      await token.mint(seller.address, lowDeposit);
      await token.connect(seller).approve(await marketplace.getAddress(), lowDeposit);

      await expect(
        marketplace.connect(seller).registerSeller(lowDeposit)
      ).to.be.revertedWith("Deposit too low");
    });

    it("should revert if already registered", async function () {
      await registerSellerHelper(seller);

      await token.mint(seller.address, DEPOSIT_AMOUNT);
      await token.connect(seller).approve(await marketplace.getAddress(), DEPOSIT_AMOUNT);
      await expect(
        marketplace.connect(seller).registerSeller(DEPOSIT_AMOUNT)
      ).to.be.revertedWith("Already registered");
    });

    it("should allow top up deposit", async function () {
      await registerSellerHelper(seller);
      const topUp = parseUnits("200");
      await token.mint(seller.address, topUp);
      await token.connect(seller).approve(await marketplace.getAddress(), topUp);
      await marketplace.connect(seller).topUpDeposit(topUp);

      const profile = await marketplace.getSellerProfile(seller.address);
      expect(profile.deposit).to.equal(DEPOSIT_AMOUNT + topUp);
    });

    it("should allow deposit withdrawal when no active funded listings", async function () {
      await registerSellerHelper(seller);
      const balBefore = await token.balanceOf(seller.address);

      await marketplace.connect(seller).withdrawDeposit(parseUnits("200"));

      const profile = await marketplace.getSellerProfile(seller.address);
      expect(profile.deposit).to.equal(DEPOSIT_AMOUNT - parseUnits("200"));
      expect(await token.balanceOf(seller.address)).to.equal(balBefore + parseUnits("200"));
    });
  });

  describe("Seller Verification", function () {
    it("should allow admin to verify a seller", async function () {
      await registerSellerHelper(seller);
      await marketplace.connect(admin).verifySeller(seller.address);

      const profile = await marketplace.getSellerProfile(seller.address);
      expect(profile.verified).to.be.true;
    });

    it("should emit SellerVerified event", async function () {
      await registerSellerHelper(seller);
      await expect(marketplace.connect(admin).verifySeller(seller.address))
        .to.emit(marketplace, "SellerVerified")
        .withArgs(seller.address);
    });

    it("should revert if not admin", async function () {
      await registerSellerHelper(seller);
      await expect(
        marketplace.connect(funder).verifySeller(seller.address)
      ).to.be.revertedWith("Not admin");
    });
  });

  describe("List Invoice", function () {
    beforeEach(async function () {
      await registerSellerHelper(seller);
    });

    it("should create a listing with askAmount", async function () {
      await createListing(seller);

      const listing = await marketplace.getListing(0);
      expect(listing.seller).to.equal(seller.address);
      expect(listing.askAmount).to.equal(askAmount);
      expect(listing.status).to.equal(0); // Open
    });

    it("should emit InvoiceListed with askAmount", async function () {
      await expect(createListing(seller))
        .to.emit(marketplace, "InvoiceListed")
        .withArgs(0, seller.address, protectedDataAddr, riskTier, amountBracket, maturityDays, discountBps, askAmount);
    });

    it("should revert if not registered", async function () {
      await expect(
        marketplace.connect(other).listInvoice(
          protectedDataAddr, riskTier, amountBracket, maturityDays, discountBps, askAmount
        )
      ).to.be.revertedWith("Not registered");
    });

    it("should revert if askAmount is zero", async function () {
      await expect(
        marketplace.connect(seller).listInvoice(
          protectedDataAddr, riskTier, amountBracket, maturityDays, discountBps, 0
        )
      ).to.be.revertedWith("Ask amount required");
    });
  });

  describe("Fund Invoice (Partial)", function () {
    beforeEach(async function () {
      await registerSellerHelper(seller);
      await createListing(seller);
      await token.connect(funder).approve(await marketplace.getAddress(), parseUnits("50000"));
    });

    it("should fund with exactly the askAmount and become Funded", async function () {
      await marketplace.connect(funder).fundInvoice(0, askAmount);

      const listing = await marketplace.getListing(0);
      expect(listing.totalFunded).to.equal(askAmount);
      expect(listing.status).to.equal(1); // Funded
    });

    it("should allow partial funding (stays Open)", async function () {
      const partial = parseUnits("400");
      await marketplace.connect(funder).fundInvoice(0, partial);

      const listing = await marketplace.getListing(0);
      expect(listing.totalFunded).to.equal(partial);
      expect(listing.status).to.equal(0); // Still Open
    });

    it("should allow multiple funders", async function () {
      await token.connect(other).approve(await marketplace.getAddress(), parseUnits("50000"));
      await token.mint(other.address, parseUnits("50000"));

      await marketplace.connect(funder).fundInvoice(0, parseUnits("600"));
      await marketplace.connect(other).fundInvoice(0, parseUnits("400"));

      const listing = await marketplace.getListing(0);
      expect(listing.totalFunded).to.equal(askAmount);
      expect(listing.status).to.equal(1); // Funded

      const contribs = await marketplace.getContributions(0);
      expect(contribs.length).to.equal(2);
      expect(contribs[0].funder).to.equal(funder.address);
      expect(contribs[1].funder).to.equal(other.address);
    });

    it("should cap contribution to remaining amount", async function () {
      await marketplace.connect(funder).fundInvoice(0, parseUnits("2000"));

      const listing = await marketplace.getListing(0);
      expect(listing.totalFunded).to.equal(askAmount); // capped to 1000
      expect(listing.status).to.equal(1); // Funded

      const contribs = await marketplace.getContributions(0);
      expect(contribs[0].amount).to.equal(askAmount);
    });

    it("should transfer contribution from funder to seller", async function () {
      const sellerBefore = await token.balanceOf(seller.address);
      await marketplace.connect(funder).fundInvoice(0, askAmount);
      const sellerAfter = await token.balanceOf(seller.address);

      expect(sellerAfter - sellerBefore).to.equal(askAmount);
    });

    it("should emit InvoiceFunded with amount and totalFunded", async function () {
      await expect(marketplace.connect(funder).fundInvoice(0, askAmount))
        .to.emit(marketplace, "InvoiceFunded")
        .withArgs(0, funder.address, askAmount, askAmount);
    });

    it("should emit InvoiceFullyFunded when fully funded", async function () {
      await expect(marketplace.connect(funder).fundInvoice(0, askAmount))
        .to.emit(marketplace, "InvoiceFullyFunded")
        .withArgs(0, askAmount);
    });

    it("should revert if self-funding", async function () {
      await token.connect(seller).approve(await marketplace.getAddress(), askAmount);
      await expect(
        marketplace.connect(seller).fundInvoice(0, askAmount)
      ).to.be.revertedWith("Cannot self-fund");
    });

    it("should revert if not open", async function () {
      await marketplace.connect(funder).fundInvoice(0, askAmount);
      await expect(
        marketplace.connect(other).fundInvoice(0, parseUnits("100"))
      ).to.be.revertedWith("Not open");
    });
  });

  describe("Settle Invoice", function () {
    beforeEach(async function () {
      await registerSellerHelper(seller);
      await createListing(seller);
      await token.connect(funder).approve(await marketplace.getAddress(), parseUnits("50000"));
      await marketplace.connect(funder).fundInvoice(0, askAmount);
      await token.connect(seller).approve(await marketplace.getAddress(), parseUnits("50000"));
    });

    it("should settle with repayment >= askAmount", async function () {
      const repay = parseUnits("1050");
      await marketplace.connect(seller).settleInvoice(0, repay);

      const listing = await marketplace.getListing(0);
      expect(listing.status).to.equal(2); // Settled
    });

    it("should transfer repayment to funder", async function () {
      const repay = parseUnits("1050");
      const funderBefore = await token.balanceOf(funder.address);
      await marketplace.connect(seller).settleInvoice(0, repay);
      const funderAfter = await token.balanceOf(funder.address);

      expect(funderAfter - funderBefore).to.equal(repay);
    });

    it("should distribute pro-rata to multiple funders", async function () {
      // Create a new listing with multiple funders
      await createListing(seller, parseUnits("1000"));
      await token.connect(other).approve(await marketplace.getAddress(), parseUnits("50000"));
      await token.mint(other.address, parseUnits("50000"));

      await marketplace.connect(funder).fundInvoice(1, parseUnits("600"));
      await marketplace.connect(other).fundInvoice(1, parseUnits("400"));

      const repay = parseUnits("1000");
      const funderBefore = await token.balanceOf(funder.address);
      const otherBefore = await token.balanceOf(other.address);

      await marketplace.connect(seller).settleInvoice(1, repay);

      const funderAfter = await token.balanceOf(funder.address);
      const otherAfter = await token.balanceOf(other.address);

      // 600/1000 * 1000 = 600 to funder, 400/1000 * 1000 = 400 to other
      expect(funderAfter - funderBefore).to.equal(parseUnits("600"));
      expect(otherAfter - otherBefore).to.equal(parseUnits("400"));
    });

    it("should revert if repay < askAmount", async function () {
      await expect(
        marketplace.connect(seller).settleInvoice(0, parseUnits("500"))
      ).to.be.revertedWith("Repay at least ask amount");
    });
  });

  describe("Claim Default", function () {
    beforeEach(async function () {
      await registerSellerHelper(seller);
      await createListing(seller);
      await token.connect(funder).approve(await marketplace.getAddress(), parseUnits("50000"));
      await marketplace.connect(funder).fundInvoice(0, askAmount);
    });

    it("should slash seller deposit and send to funder", async function () {
      const funderBefore = await token.balanceOf(funder.address);
      await marketplace.connect(funder).claimDefault(0);

      const listing = await marketplace.getListing(0);
      expect(listing.status).to.equal(4); // Defaulted

      const profile = await marketplace.getSellerProfile(seller.address);
      // Deposit was 500, askAmount was 1000 → slash min(500, 1000) = 500
      expect(profile.deposit).to.equal(0);

      const funderAfter = await token.balanceOf(funder.address);
      expect(funderAfter - funderBefore).to.equal(DEPOSIT_AMOUNT);
    });

    it("should emit InvoiceDefaulted with slashed amount", async function () {
      await expect(marketplace.connect(funder).claimDefault(0))
        .to.emit(marketplace, "InvoiceDefaulted")
        .withArgs(0, DEPOSIT_AMOUNT);
    });

    it("should increment totalDefaulted", async function () {
      await marketplace.connect(funder).claimDefault(0);
      const profile = await marketplace.getSellerProfile(seller.address);
      expect(profile.totalDefaulted).to.equal(1);
    });

    it("should revert if not funder", async function () {
      await expect(
        marketplace.connect(seller).claimDefault(0)
      ).to.be.revertedWith("Only funder");
    });
  });

  describe("Withdraw Deposit", function () {
    it("should block withdrawal when funded listings exist", async function () {
      await registerSellerHelper(seller);
      await createListing(seller);
      await token.connect(funder).approve(await marketplace.getAddress(), parseUnits("50000"));
      await marketplace.connect(funder).fundInvoice(0, askAmount);

      await expect(
        marketplace.connect(seller).withdrawDeposit(parseUnits("100"))
      ).to.be.revertedWith("Has active funded listings");
    });

    it("should allow withdrawal after settlement", async function () {
      await registerSellerHelper(seller);
      await createListing(seller);
      await token.connect(funder).approve(await marketplace.getAddress(), parseUnits("50000"));
      await marketplace.connect(funder).fundInvoice(0, askAmount);

      // Settle first
      await token.connect(seller).approve(await marketplace.getAddress(), parseUnits("50000"));
      await marketplace.connect(seller).settleInvoice(0, askAmount);

      // Now can withdraw
      await marketplace.connect(seller).withdrawDeposit(parseUnits("100"));
      const profile = await marketplace.getSellerProfile(seller.address);
      expect(profile.deposit).to.equal(DEPOSIT_AMOUNT - parseUnits("100"));
    });
  });

  describe("Cancel Invoice", function () {
    beforeEach(async function () {
      await registerSellerHelper(seller);
      await createListing(seller);
    });

    it("should cancel an open listing", async function () {
      await marketplace.connect(seller).cancelInvoice(0);
      const listing = await marketplace.getListing(0);
      expect(listing.status).to.equal(3); // Cancelled
    });

    it("should cancel and refund partial contributions", async function () {
      // Partially fund first
      await token.connect(funder).approve(await marketplace.getAddress(), parseUnits("50000"));
      await marketplace.connect(funder).fundInvoice(0, parseUnits("300"));

      const funderBefore = await token.balanceOf(funder.address);
      // Seller must approve contract to pull back refunds
      await token.connect(seller).approve(await marketplace.getAddress(), parseUnits("50000"));
      await marketplace.connect(seller).cancelInvoice(0);

      const funderAfter = await token.balanceOf(funder.address);
      expect(funderAfter - funderBefore).to.equal(parseUnits("300"));
    });

    it("should revert if not seller", async function () {
      await expect(marketplace.connect(funder).cancelInvoice(0)).to.be.revertedWith("Not seller");
    });

    it("should revert if already funded", async function () {
      await token.connect(funder).approve(await marketplace.getAddress(), parseUnits("50000"));
      await marketplace.connect(funder).fundInvoice(0, askAmount);
      await expect(marketplace.connect(seller).cancelInvoice(0)).to.be.revertedWith("Cannot cancel");
    });
  });

  describe("Full Flow: Register → List → Fund → Settle", function () {
    it("should complete full lifecycle", async function () {
      await registerSellerHelper(seller);
      await createListing(seller, parseUnits("950"));

      await token.connect(funder).approve(await marketplace.getAddress(), parseUnits("50000"));
      await marketplace.connect(funder).fundInvoice(0, parseUnits("950"));

      let listing = await marketplace.getListing(0);
      expect(listing.totalFunded).to.equal(parseUnits("950"));

      await token.connect(seller).approve(await marketplace.getAddress(), parseUnits("50000"));
      await marketplace.connect(seller).settleInvoice(0, parseUnits("1000"));

      listing = await marketplace.getListing(0);
      expect(listing.status).to.equal(2); // Settled

      const profile = await marketplace.getSellerProfile(seller.address);
      expect(profile.totalListed).to.equal(1);
      expect(profile.totalFunded).to.equal(1);
      expect(profile.totalSettled).to.equal(1);
      expect(profile.deposit).to.equal(DEPOSIT_AMOUNT); // untouched
    });
  });

  describe("Full Flow: Register → List → Fund → Default → Slash", function () {
    it("should slash deposit on default", async function () {
      await registerSellerHelper(seller);
      await createListing(seller, parseUnits("950"));

      await token.connect(funder).approve(await marketplace.getAddress(), parseUnits("50000"));
      await marketplace.connect(funder).fundInvoice(0, parseUnits("950"));

      const funderBefore = await token.balanceOf(funder.address);
      await marketplace.connect(funder).claimDefault(0);

      const profile = await marketplace.getSellerProfile(seller.address);
      expect(profile.totalDefaulted).to.equal(1);
      expect(profile.deposit).to.equal(0); // 500 < 950, all slashed

      const funderAfter = await token.balanceOf(funder.address);
      expect(funderAfter - funderBefore).to.equal(DEPOSIT_AMOUNT);
    });
  });
});
