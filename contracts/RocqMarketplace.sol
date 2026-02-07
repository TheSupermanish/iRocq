// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

interface IERC20 {
    function transferFrom(address from, address to, uint256 amount) external returns (bool);
    function transfer(address to, uint256 amount) external returns (bool);
    function balanceOf(address account) external view returns (uint256);
}

/**
 * @title RocqMarketplace
 * @notice Confidential invoice factoring marketplace with hybrid escrow.
 *         Invoice data stays encrypted via iExec DataProtector.
 *         Only anonymized risk metadata is stored on-chain.
 *         All funding/repayment uses mUSDC (6 decimals).
 *
 * Escrow model:
 *   FUND:    funder --> contract (escrow)
 *   FULL:    contract --> seller (askAmount - fee), --> platform (fee)
 *   SETTLE:  seller --> contract (faceValue)
 *   REDEEM:  contract --> funder (pro-rata share of faceValue)
 *   CANCEL:  contract --> funders (refund from escrow)
 *   DEFAULT: contract --> funders (slashed seller deposit, pro-rata)
 */
contract RocqMarketplace {
    enum ListingStatus { Open, Funded, Settled, Cancelled, Defaulted }

    struct SellerProfile {
        uint256 deposit;
        bool    verified;
        uint32  totalListed;
        uint32  totalFunded;
        uint32  totalSettled;
        uint32  totalDefaulted;
    }

    struct Listing {
        address seller;
        address protectedDataAddr;
        uint8   riskTier;         // 0=A, 1=B, 2=C
        uint8   amountBracket;    // 0-4
        uint16  maturityDays;
        uint16  discountBps;      // seller-set, min 400 (4%)
        uint256 faceValue;        // verified invoice amount
        uint256 askAmount;        // faceValue * (10000 - discountBps) / 10000
        uint256 totalFunded;      // mUSDC contributed so far
        uint256 totalRepaid;      // set when seller settles
        bool    fundsReleased;    // true after escrow released to seller
        uint64  listedAt;
        ListingStatus status;
    }

    struct Contribution {
        address funder;
        uint256 amount;
        uint64  fundedAt;
        bool    redeemed;
    }

    IERC20  public immutable token;
    address public admin;
    uint16  public platformFeeBps = 100;  // 1%
    address public platformWallet;

    Listing[] public listings;
    mapping(address => SellerProfile) public sellers;
    mapping(uint256 => Contribution[]) internal _contributions;

    uint256 public constant MIN_REGISTRATION_DEPOSIT = 100e6; // 100 mUSDC (6 decimals)
    uint16  public constant MIN_DISCOUNT_BPS = 400;           // 4%
    uint16  public constant MAX_DISCOUNT_BPS = 5000;          // 50%

    // ── Events ──────────────────────────────────────────────────

    event SellerRegistered(address indexed seller, uint256 deposit);
    event SellerVerified(address indexed seller);
    event SellerDepositWithdrawn(address indexed seller, uint256 amount);

    event InvoiceListed(
        uint256 indexed listingId,
        address indexed seller,
        address protectedDataAddr,
        uint8   riskTier,
        uint8   amountBracket,
        uint16  maturityDays,
        uint16  discountBps,
        uint256 faceValue,
        uint256 askAmount
    );

    event InvoiceFunded(uint256 indexed listingId, address indexed funder, uint256 amount, uint256 totalFunded);
    event InvoiceFullyFunded(uint256 indexed listingId, uint256 totalFunded);
    event FundsReleased(uint256 indexed listingId, uint256 sellerAmount);
    event PlatformFeeCollected(uint256 indexed listingId, uint256 fee);
    event InvoiceSettled(uint256 indexed listingId, uint256 repaidAmount);
    event FundsRedeemed(uint256 indexed listingId, address indexed funder, uint256 amount);
    event InvoiceCancelled(uint256 indexed listingId);
    event InvoiceDefaulted(uint256 indexed listingId, uint256 slashedAmount);

    // ── Modifiers ───────────────────────────────────────────────

    modifier onlySeller(uint256 _listingId) {
        require(listings[_listingId].seller == msg.sender, "Not seller");
        _;
    }

    modifier onlyAdmin() {
        require(msg.sender == admin, "Not admin");
        _;
    }

    // ── Constructor ─────────────────────────────────────────────

    constructor(address _token, address _platformWallet) {
        token = IERC20(_token);
        admin = msg.sender;
        platformWallet = _platformWallet;
    }

    // ── Admin ───────────────────────────────────────────────────

    function setPlatformFee(uint16 _feeBps) external onlyAdmin {
        require(_feeBps <= 1000, "Fee too high"); // max 10%
        platformFeeBps = _feeBps;
    }

    function setPlatformWallet(address _wallet) external onlyAdmin {
        require(_wallet != address(0), "Zero address");
        platformWallet = _wallet;
    }

    // ── Seller Registration ─────────────────────────────────────

    function registerSeller(uint256 _depositAmount) external {
        require(_depositAmount >= MIN_REGISTRATION_DEPOSIT, "Deposit too low");
        require(sellers[msg.sender].deposit == 0, "Already registered");

        require(token.transferFrom(msg.sender, address(this), _depositAmount), "Deposit transfer failed");
        sellers[msg.sender].deposit = _depositAmount;

        emit SellerRegistered(msg.sender, _depositAmount);
    }

    function topUpDeposit(uint256 _amount) external {
        require(sellers[msg.sender].deposit > 0, "Not registered");
        require(token.transferFrom(msg.sender, address(this), _amount), "Transfer failed");
        sellers[msg.sender].deposit += _amount;
    }

    function withdrawDeposit(uint256 _amount) external {
        SellerProfile storage profile = sellers[msg.sender];
        require(profile.deposit >= _amount, "Insufficient deposit");

        for (uint256 i = 0; i < listings.length; i++) {
            if (listings[i].seller == msg.sender && listings[i].status == ListingStatus.Funded) {
                revert("Has active funded listings");
            }
        }

        profile.deposit -= _amount;
        require(token.transfer(msg.sender, _amount), "Withdraw failed");
        emit SellerDepositWithdrawn(msg.sender, _amount);
    }

    function verifySeller(address _seller) external onlyAdmin {
        require(sellers[_seller].deposit > 0, "Not registered");
        sellers[_seller].verified = true;
        emit SellerVerified(_seller);
    }

    // ── Listing ─────────────────────────────────────────────────

    function _bracketUpperBound(uint8 _bracket) internal pure returns (uint256) {
        if (_bracket == 0) return    10_000e6;  // 1k-10k
        if (_bracket == 1) return    50_000e6;  // 10k-50k
        if (_bracket == 2) return   100_000e6;  // 50k-100k
        if (_bracket == 3) return   500_000e6;  // 100k-500k
        return                    5_000_000e6;  // 500k+ (cap at 5M)
    }

    function listInvoice(
        address _protectedDataAddr,
        uint8   _riskTier,
        uint8   _amountBracket,
        uint16  _maturityDays,
        uint16  _discountBps,
        uint256 _faceValue
    ) external returns (uint256 listingId) {
        require(sellers[msg.sender].deposit > 0, "Not registered");
        require(_riskTier <= 2, "Invalid risk tier");
        require(_amountBracket <= 4, "Invalid amount bracket");
        require(_discountBps >= MIN_DISCOUNT_BPS, "Discount too low");
        require(_discountBps <= MAX_DISCOUNT_BPS, "Discount too high");
        require(_faceValue > 0, "Face value required");
        require(_faceValue <= _bracketUpperBound(_amountBracket), "Face value exceeds bracket");

        uint256 askAmount = (_faceValue * (10000 - _discountBps)) / 10000;

        listingId = listings.length;
        listings.push(Listing({
            seller: msg.sender,
            protectedDataAddr: _protectedDataAddr,
            riskTier: _riskTier,
            amountBracket: _amountBracket,
            maturityDays: _maturityDays,
            discountBps: _discountBps,
            faceValue: _faceValue,
            askAmount: askAmount,
            totalFunded: 0,
            totalRepaid: 0,
            fundsReleased: false,
            listedAt: uint64(block.timestamp),
            status: ListingStatus.Open
        }));

        sellers[msg.sender].totalListed++;

        emit InvoiceListed(
            listingId, msg.sender, _protectedDataAddr,
            _riskTier, _amountBracket, _maturityDays, _discountBps,
            _faceValue, askAmount
        );
    }

    // ── Funding (Escrow) ────────────────────────────────────────

    function fundInvoice(uint256 _listingId, uint256 _amount) external {
        Listing storage listing = listings[_listingId];
        require(listing.status == ListingStatus.Open, "Not open");
        require(msg.sender != listing.seller, "Cannot self-fund");
        require(_amount > 0, "Amount must be > 0");

        uint256 remaining = listing.askAmount - listing.totalFunded;
        require(remaining > 0, "Already fully funded");

        // Cap contribution to remaining amount
        uint256 contribution = _amount > remaining ? remaining : _amount;

        listing.totalFunded += contribution;
        _contributions[_listingId].push(Contribution({
            funder: msg.sender,
            amount: contribution,
            fundedAt: uint64(block.timestamp),
            redeemed: false
        }));

        // Transfer to contract (escrow), NOT to seller
        require(token.transferFrom(msg.sender, address(this), contribution), "Transfer failed");
        emit InvoiceFunded(_listingId, msg.sender, contribution, listing.totalFunded);

        // Check if fully funded → release to seller
        if (listing.totalFunded >= listing.askAmount) {
            listing.status = ListingStatus.Funded;
            sellers[listing.seller].totalFunded++;
            emit InvoiceFullyFunded(_listingId, listing.totalFunded);

            _releaseFunds(_listingId);
        }
    }

    /// @dev Release escrowed funds to seller (minus platform fee)
    function _releaseFunds(uint256 _listingId) internal {
        Listing storage listing = listings[_listingId];
        require(!listing.fundsReleased, "Already released");

        uint256 fee = (listing.askAmount * platformFeeBps) / 10000;
        uint256 sellerAmount = listing.askAmount - fee;

        listing.fundsReleased = true;

        require(token.transfer(listing.seller, sellerAmount), "Seller transfer failed");
        if (fee > 0 && platformWallet != address(0)) {
            require(token.transfer(platformWallet, fee), "Fee transfer failed");
            emit PlatformFeeCollected(_listingId, fee);
        }

        emit FundsReleased(_listingId, sellerAmount);
    }

    // ── Settlement ──────────────────────────────────────────────

    /// @notice Seller repays faceValue to contract. Funders can then call redeemFunds().
    function settleInvoice(uint256 _listingId) external onlySeller(_listingId) {
        Listing storage listing = listings[_listingId];
        require(listing.status == ListingStatus.Funded, "Not funded");

        listing.totalRepaid = listing.faceValue;
        listing.status = ListingStatus.Settled;
        sellers[msg.sender].totalSettled++;

        // Transfer faceValue from seller to contract
        require(token.transferFrom(msg.sender, address(this), listing.faceValue), "Repayment failed");

        emit InvoiceSettled(_listingId, listing.faceValue);
    }

    // ── Funder Redeem ───────────────────────────────────────────

    /// @notice Funder claims pro-rata share of repayment after settlement.
    function redeemFunds(uint256 _listingId) external {
        Listing storage listing = listings[_listingId];
        require(listing.status == ListingStatus.Settled, "Not settled");

        Contribution[] storage contribs = _contributions[_listingId];
        uint256 totalRedeemable = 0;

        for (uint256 i = 0; i < contribs.length; i++) {
            if (contribs[i].funder == msg.sender && !contribs[i].redeemed) {
                uint256 share = (listing.totalRepaid * contribs[i].amount) / listing.totalFunded;
                contribs[i].redeemed = true;
                totalRedeemable += share;
            }
        }

        require(totalRedeemable > 0, "Nothing to redeem");
        require(token.transfer(msg.sender, totalRedeemable), "Redeem transfer failed");

        emit FundsRedeemed(_listingId, msg.sender, totalRedeemable);
    }

    // ── Cancellation ────────────────────────────────────────────

    /// @notice Cancel an open listing. Refund escrowed contributions from contract.
    function cancelInvoice(uint256 _listingId) external onlySeller(_listingId) {
        Listing storage listing = listings[_listingId];
        require(listing.status == ListingStatus.Open, "Cannot cancel");

        listing.status = ListingStatus.Cancelled;

        // Refund any partial contributions from contract escrow
        if (listing.totalFunded > 0) {
            Contribution[] storage contribs = _contributions[_listingId];
            for (uint256 i = 0; i < contribs.length; i++) {
                if (contribs[i].amount > 0) {
                    require(
                        token.transfer(contribs[i].funder, contribs[i].amount),
                        "Refund failed"
                    );
                }
            }
        }

        emit InvoiceCancelled(_listingId);
    }

    // ── Default ─────────────────────────────────────────────────

    /// @notice Any funder can report default and trigger deposit slash to all funders
    function claimDefault(uint256 _listingId) external {
        Listing storage listing = listings[_listingId];
        require(listing.status == ListingStatus.Funded, "Not funded");

        Contribution[] storage contribs = _contributions[_listingId];
        bool isFunder = false;
        for (uint256 i = 0; i < contribs.length; i++) {
            if (contribs[i].funder == msg.sender) {
                isFunder = true;
                break;
            }
        }
        require(isFunder, "Only funder");

        listing.status = ListingStatus.Defaulted;
        sellers[listing.seller].totalDefaulted++;

        // Slash seller deposit and distribute pro-rata to funders
        SellerProfile storage profile = sellers[listing.seller];
        uint256 slashAmount = profile.deposit < listing.askAmount
            ? profile.deposit
            : listing.askAmount;

        if (slashAmount > 0) {
            profile.deposit -= slashAmount;
            for (uint256 i = 0; i < contribs.length; i++) {
                uint256 share = (slashAmount * contribs[i].amount) / listing.totalFunded;
                if (share > 0) {
                    require(token.transfer(contribs[i].funder, share), "Slash transfer failed");
                }
            }
        }

        emit InvoiceDefaulted(_listingId, slashAmount);
    }

    // ── View Functions ──────────────────────────────────────────

    function getListingCount() external view returns (uint256) {
        return listings.length;
    }

    function getListing(uint256 _listingId) external view returns (Listing memory) {
        return listings[_listingId];
    }

    function getSellerProfile(address _seller) external view returns (SellerProfile memory) {
        return sellers[_seller];
    }

    function getContributions(uint256 _listingId) external view returns (Contribution[] memory) {
        return _contributions[_listingId];
    }

    function getContributionCount(uint256 _listingId) external view returns (uint256) {
        return _contributions[_listingId].length;
    }

    function getOpenListings() external view returns (Listing[] memory, uint256[] memory) {
        uint256 count = 0;
        for (uint256 i = 0; i < listings.length; i++) {
            if (listings[i].status == ListingStatus.Open) count++;
        }

        Listing[] memory openListings = new Listing[](count);
        uint256[] memory ids = new uint256[](count);
        uint256 idx = 0;
        for (uint256 i = 0; i < listings.length; i++) {
            if (listings[i].status == ListingStatus.Open) {
                openListings[idx] = listings[i];
                ids[idx] = i;
                idx++;
            }
        }
        return (openListings, ids);
    }
}
