import { expect } from "chai";
import hre from "hardhat";
import { MockUSD } from "../typechain-types";
import { SignerWithAddress } from "@nomicfoundation/hardhat-ethers/signers";

const { ethers } = hre;

describe("MockUSD", function () {
  let token: MockUSD;
  let owner: SignerWithAddress;
  let alice: SignerWithAddress;
  let bob: SignerWithAddress;

  const DECIMALS = 6;
  const parseUnits = (amount: string) => ethers.parseUnits(amount, DECIMALS);

  beforeEach(async function () {
    [owner, alice, bob] = await ethers.getSigners();

    const TokenFactory = await ethers.getContractFactory("MockUSD");
    token = await TokenFactory.deploy();
  });

  describe("Deployment", function () {
    it("should have correct name", async function () {
      expect(await token.name()).to.equal("Mock USD");
    });

    it("should have correct symbol", async function () {
      expect(await token.symbol()).to.equal("MUSD");
    });

    it("should have 6 decimals (like USDC)", async function () {
      expect(await token.decimals()).to.equal(6);
    });

    it("should start with zero total supply", async function () {
      expect(await token.totalSupply()).to.equal(0);
    });
  });

  describe("Minting", function () {
    it("should allow anyone to mint tokens", async function () {
      await token.connect(alice).mint(alice.address, parseUnits("1000"));
      expect(await token.balanceOf(alice.address)).to.equal(parseUnits("1000"));
    });

    it("should increase total supply when minting", async function () {
      await token.mint(alice.address, parseUnits("500"));
      await token.mint(bob.address, parseUnits("300"));
      expect(await token.totalSupply()).to.equal(parseUnits("800"));
    });

    it("should emit Transfer event from zero address", async function () {
      await expect(token.mint(alice.address, parseUnits("100")))
        .to.emit(token, "Transfer")
        .withArgs(ethers.ZeroAddress, alice.address, parseUnits("100"));
    });

    it("should allow minting to any address", async function () {
      await token.connect(bob).mint(alice.address, parseUnits("50"));
      expect(await token.balanceOf(alice.address)).to.equal(parseUnits("50"));
    });
  });

  describe("Transfer", function () {
    beforeEach(async function () {
      await token.mint(alice.address, parseUnits("1000"));
    });

    it("should transfer tokens between accounts", async function () {
      await token.connect(alice).transfer(bob.address, parseUnits("100"));
      expect(await token.balanceOf(alice.address)).to.equal(parseUnits("900"));
      expect(await token.balanceOf(bob.address)).to.equal(parseUnits("100"));
    });

    it("should emit Transfer event", async function () {
      await expect(token.connect(alice).transfer(bob.address, parseUnits("100")))
        .to.emit(token, "Transfer")
        .withArgs(alice.address, bob.address, parseUnits("100"));
    });

    it("should revert if sender has insufficient balance", async function () {
      await expect(
        token.connect(alice).transfer(bob.address, parseUnits("2000"))
      ).to.be.revertedWith("Insufficient balance");
    });

    it("should allow transfer of zero tokens", async function () {
      await token.connect(alice).transfer(bob.address, 0);
      expect(await token.balanceOf(alice.address)).to.equal(parseUnits("1000"));
    });
  });

  describe("Approve", function () {
    it("should set allowance", async function () {
      await token.connect(alice).approve(bob.address, parseUnits("500"));
      expect(await token.allowance(alice.address, bob.address)).to.equal(
        parseUnits("500")
      );
    });

    it("should emit Approval event", async function () {
      await expect(token.connect(alice).approve(bob.address, parseUnits("500")))
        .to.emit(token, "Approval")
        .withArgs(alice.address, bob.address, parseUnits("500"));
    });

    it("should update existing allowance", async function () {
      await token.connect(alice).approve(bob.address, parseUnits("500"));
      await token.connect(alice).approve(bob.address, parseUnits("200"));
      expect(await token.allowance(alice.address, bob.address)).to.equal(
        parseUnits("200")
      );
    });
  });

  describe("TransferFrom", function () {
    beforeEach(async function () {
      await token.mint(alice.address, parseUnits("1000"));
      await token.connect(alice).approve(bob.address, parseUnits("500"));
    });

    it("should transfer tokens on behalf of owner", async function () {
      await token.connect(bob).transferFrom(alice.address, bob.address, parseUnits("200"));
      expect(await token.balanceOf(alice.address)).to.equal(parseUnits("800"));
      expect(await token.balanceOf(bob.address)).to.equal(parseUnits("200"));
    });

    it("should decrease allowance after transfer", async function () {
      await token.connect(bob).transferFrom(alice.address, bob.address, parseUnits("200"));
      expect(await token.allowance(alice.address, bob.address)).to.equal(
        parseUnits("300")
      );
    });

    it("should emit Transfer event", async function () {
      await expect(
        token.connect(bob).transferFrom(alice.address, bob.address, parseUnits("100"))
      )
        .to.emit(token, "Transfer")
        .withArgs(alice.address, bob.address, parseUnits("100"));
    });

    it("should revert if allowance is insufficient", async function () {
      await expect(
        token.connect(bob).transferFrom(alice.address, bob.address, parseUnits("600"))
      ).to.be.revertedWith("Insufficient allowance");
    });

    it("should revert if balance is insufficient", async function () {
      await token.connect(alice).approve(bob.address, parseUnits("2000"));
      await expect(
        token.connect(bob).transferFrom(alice.address, bob.address, parseUnits("2000"))
      ).to.be.revertedWith("Insufficient balance");
    });

    it("should allow transferring to a third party", async function () {
      await token
        .connect(bob)
        .transferFrom(alice.address, owner.address, parseUnits("100"));
      expect(await token.balanceOf(owner.address)).to.equal(parseUnits("100"));
    });
  });
});
