// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract BetYourLife {
    struct Bet {
        uint256 id;
        address creator;
        address acceptor;
        address arbiter;
        uint256 amount;
        string description;
        bool isAccepted;
        bool isResolved;
        address winner;
    }

    uint256 public betCount;
    mapping(uint256 => Bet) public bets;

    event BetCreated(uint256 indexed id, address indexed creator, uint256 amount, string description);
    event BetAccepted(uint256 indexed id, address indexed acceptor);
    event BetResolved(uint256 indexed id, address indexed winner, uint256 amount);

    function createBet(string memory _description, address _arbiter) external payable {
        require(msg.value > 0, "Bet amount must be greater than 0");
        
        betCount++;
        bets[betCount] = Bet({
            id: betCount,
            creator: msg.sender,
            acceptor: address(0),
            arbiter: _arbiter,
            amount: msg.value,
            description: _description,
            isAccepted: false,
            isResolved: false,
            winner: address(0)
        });

        emit BetCreated(betCount, msg.sender, msg.value, _description);
    }

    function acceptBet(uint256 _betId) external payable {
        Bet storage bet = bets[_betId];
        require(bet.id == _betId, "Bet does not exist");
        require(!bet.isAccepted, "Bet already accepted");
        require(msg.value == bet.amount, "Must send exact bet amount");
        require(msg.sender != bet.creator, "Creator cannot accept own bet");

        bet.acceptor = msg.sender;
        bet.isAccepted = true;

        emit BetAccepted(_betId, msg.sender);
    }

    function resolveBet(uint256 _betId, address _winner) external {
        Bet storage bet = bets[_betId];
        require(bet.isAccepted, "Bet not accepted yet");
        require(!bet.isResolved, "Bet already resolved");
        require(msg.sender == bet.arbiter, "Only arbiter can resolve");
        require(_winner == bet.creator || _winner == bet.acceptor, "Winner must be creator or acceptor");

        bet.isResolved = true;
        bet.winner = _winner;

        uint256 totalAmount = bet.amount * 2;
        payable(_winner).transfer(totalAmount);

        emit BetResolved(_betId, _winner, totalAmount);
    }
}
