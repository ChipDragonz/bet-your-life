// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

contract PolyMarketClone {
    using SafeERC20 for IERC20;

    IERC20 public cUSDToken;
    address public oracle; // Centralized oracle for MVP

    enum MarketOutcome { UNRESOLVED, YES, NO }

    struct Market {
        uint256 id;
        string question;
        string imageUrl;
        uint256 poolYes;
        uint256 poolNo;
        MarketOutcome outcome;
        bool isResolved;
        uint256 endTime;
    }

    uint256 public marketCount;
    mapping(uint256 => Market) public markets;
    
    // marketId => user => amount bet on Yes
    mapping(uint256 => mapping(address => uint256)) public betsYes;
    // marketId => user => amount bet on No
    mapping(uint256 => mapping(address => uint256)) public betsNo;
    
    // To track total winnings (Leaderboard)
    mapping(address => uint256) public userWinnings;

    event MarketCreated(uint256 indexed id, string question, uint256 endTime);
    event BetPlaced(uint256 indexed marketId, address indexed user, bool isYes, uint256 amount);
    event MarketResolved(uint256 indexed marketId, MarketOutcome outcome);
    event WinningsClaimed(uint256 indexed marketId, address indexed user, uint256 amount);

    constructor(address _cUSDToken) {
        cUSDToken = IERC20(_cUSDToken);
        oracle = msg.sender; // Khởi tạo người deploy contract làm Oracle
    }

    // Admin / Oracle tạo ra các sự kiện để người dùng cá cược
    function createMarket(string memory _question, string memory _imageUrl, uint256 _endTime) external {
        require(msg.sender == oracle, "Only oracle can create markets");
        
        marketCount++;
        markets[marketCount] = Market({
            id: marketCount,
            question: _question,
            imageUrl: _imageUrl,
            poolYes: 0,
            poolNo: 0,
            outcome: MarketOutcome.UNRESOLVED,
            isResolved: false,
            endTime: _endTime
        });

        emit MarketCreated(marketCount, _question, _endTime);
    }

    // Người chơi chọn YES hoặc NO và nạp cUSD vào Pool
    function placeBet(uint256 _marketId, bool _isYes, uint256 _amount) external {
        Market storage market = markets[_marketId];
        require(market.id == _marketId, "Market does not exist");
        require(!market.isResolved, "Market already resolved");
        require(block.timestamp < market.endTime, "Market betting phase ended");
        require(_amount > 0, "Bet amount must be greater than 0");

        // Chuyển cUSD từ ví người dùng vào Contract
        cUSDToken.safeTransferFrom(msg.sender, address(this), _amount);

        if (_isYes) {
            market.poolYes += _amount;
            betsYes[_marketId][msg.sender] += _amount;
        } else {
            market.poolNo += _amount;
            betsNo[_marketId][msg.sender] += _amount;
        }

        emit BetPlaced(_marketId, msg.sender, _isYes, _amount);
    }

    // Oracle chốt kết quả khi sự kiện kết thúc
    function resolveMarket(uint256 _marketId, MarketOutcome _outcome) external {
        require(msg.sender == oracle, "Only oracle can resolve");
        Market storage market = markets[_marketId];
        require(!market.isResolved, "Market already resolved");
        require(_outcome == MarketOutcome.YES || _outcome == MarketOutcome.NO, "Invalid outcome");

        market.isResolved = true;
        market.outcome = _outcome;

        emit MarketResolved(_marketId, _outcome);
    }

    // Những người thắng gọi hàm này để nhận lại tiền cọc + chia tiền thưởng từ Pool thua
    function claimWinnings(uint256 _marketId) external {
        Market storage market = markets[_marketId];
        require(market.isResolved, "Market not resolved");

        uint256 userBet;
        uint256 winningPool;
        uint256 losingPool;

        if (market.outcome == MarketOutcome.YES) {
            userBet = betsYes[_marketId][msg.sender];
            winningPool = market.poolYes;
            losingPool = market.poolNo;
            betsYes[_marketId][msg.sender] = 0; // Prevent re-entrancy
        } else if (market.outcome == MarketOutcome.NO) {
            userBet = betsNo[_marketId][msg.sender];
            winningPool = market.poolNo;
            losingPool = market.poolYes;
            betsNo[_marketId][msg.sender] = 0; // Prevent re-entrancy
        }

        require(userBet > 0, "No winning bets to claim");

        // Công thức chia tiền: Tiền gốc + (Tiền gốc / Tổng pool thắng) * Tổng pool thua
        uint256 reward = userBet + (userBet * losingPool) / winningPool;
        
        userWinnings[msg.sender] += reward;
        cUSDToken.safeTransfer(msg.sender, reward);

        emit WinningsClaimed(_marketId, msg.sender, reward);
    }
}
