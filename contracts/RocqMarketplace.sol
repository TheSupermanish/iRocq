// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title RocqMarketplace
 * @notice Minimal marketplace for confidential invoice factoring.
 *         Invoice data stays encrypted via iExec DataProtector.
 *         Only anonymized risk metadata is stored on-chain.
 */
contract RocqMarketplace {
    enum ListingStatus { Open, Funded, Settled, Cancelled }

    struct Listing {
        address seller;
        address protectedDataAddr;  // iExec DataProtector dataset address
        uint8 riskTier;             // 0=A, 1=B, 2=C
        uint8 amountBracket;        // 0=1k-10k, 1=10k-50k, 2=50k-100k, 3=100k-500k, 4=500k+
        uint16 maturityDays;
        uint16 discountBps;         // basis points (e.g. 500 = 5%)
        address funder;
        uint256 fundedAmount;
        uint256 listedAt;
        ListingStatus status;
    }

    Listing[] public listings;

    event InvoiceListed(
        uint256 indexed listingId,
        address indexed seller,
        address protectedDataAddr,
        uint8 riskTier,
        uint8 amountBracket,
        uint16 maturityDays,
        uint16 discountBps
    );

    event InvoiceFunded(
        uint256 indexed listingId,
        address indexed funder,
        uint256 amount
    );

    event InvoiceSettled(uint256 indexed listingId);
    event InvoiceCancelled(uint256 indexed listingId);

    modifier onlySeller(uint256 _listingId) {
        require(listings[_listingId].seller == msg.sender, "Not seller");
        _;
    }

    function listInvoice(
        address _protectedDataAddr,
        uint8 _riskTier,
        uint8 _amountBracket,
        uint16 _maturityDays,
        uint16 _discountBps
    ) external returns (uint256 listingId) {
        require(_riskTier <= 2, "Invalid risk tier");
        require(_amountBracket <= 4, "Invalid amount bracket");
        require(_discountBps <= 10000, "Invalid discount");

        listingId = listings.length;
        listings.push(Listing({
            seller: msg.sender,
            protectedDataAddr: _protectedDataAddr,
            riskTier: _riskTier,
            amountBracket: _amountBracket,
            maturityDays: _maturityDays,
            discountBps: _discountBps,
            funder: address(0),
            fundedAmount: 0,
            listedAt: block.timestamp,
            status: ListingStatus.Open
        }));

        emit InvoiceListed(
            listingId,
            msg.sender,
            _protectedDataAddr,
            _riskTier,
            _amountBracket,
            _maturityDays,
            _discountBps
        );
    }

    function fundInvoice(uint256 _listingId) external payable {
        Listing storage listing = listings[_listingId];
        require(listing.status == ListingStatus.Open, "Not open");
        require(msg.value > 0, "No funds sent");
        require(msg.sender != listing.seller, "Cannot self-fund");

        listing.funder = msg.sender;
        listing.fundedAmount = msg.value;
        listing.status = ListingStatus.Funded;

        // Transfer funds to seller immediately (simplified for hackathon)
        (bool sent, ) = listing.seller.call{value: msg.value}("");
        require(sent, "Transfer failed");

        emit InvoiceFunded(_listingId, msg.sender, msg.value);
    }

    function settleInvoice(uint256 _listingId) external onlySeller(_listingId) {
        Listing storage listing = listings[_listingId];
        require(listing.status == ListingStatus.Funded, "Not funded");

        listing.status = ListingStatus.Settled;
        emit InvoiceSettled(_listingId);
    }

    function cancelInvoice(uint256 _listingId) external onlySeller(_listingId) {
        Listing storage listing = listings[_listingId];
        require(listing.status == ListingStatus.Open, "Cannot cancel");

        listing.status = ListingStatus.Cancelled;
        emit InvoiceCancelled(_listingId);
    }

    function getListingCount() external view returns (uint256) {
        return listings.length;
    }

    function getListing(uint256 _listingId) external view returns (Listing memory) {
        return listings[_listingId];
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
