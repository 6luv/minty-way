// SPDX-License-Identifier: GPL-3.0

pragma solidity >=0.8.2 <0.9.0;

interface IERC20 {
    function balanceOf(address account) external view returns (uint256);
    function transfer(address recipient, uint256 amount) external returns (bool);
}

contract Launchpad {
    struct ILotteryWinner {
        address buyer;
        uint wins;
    }

    // 모든 기간은 시작 시각을 포함하고 종료 시각은 포함하지 않는다
    struct Schedule {
        uint subscriptionStart;
        uint subscriptionEnd;
        uint ticketStart;
        uint ticketEnd;
        uint lotteryStart;
        uint lotteryEnd;
        uint redemptionAt;
    }

    // 판매 조건: 배포할 때 정하고 바꿀 수 없다
    address public immutable owner;
    address public immutable tokenAddress;
    address payable public immutable launchpadOwner;
    address payable public immutable mintyWay;
    uint public immutable ticketPrice;
    uint public immutable winningTickets;
    uint public immutable tokensPerTicket;
    uint public immutable targetAmount;
    Schedule public schedule;

    uint public subscriberCount;
    bool public isLotteryExcuted;
    bool public isRedemptionExcuted;

    // 아직 수령하거나 환불받지 않은 티켓 수
    mapping(address => uint) ticketAmount;
    mapping(address => bool) public subscribers;
    mapping(address => uint) public winners;
    address[] public buyer;

    constructor(
        address _tokenAddress,
        address payable _launchpadOwner,
        address payable _mintyWay,
        uint _ticketPrice,
        uint _winningTickets,
        uint _tokenPool,
        Schedule memory _schedule
    ) {
        require(_tokenAddress != address(0), unicode"주소가 잘못되었습니다.");
        require(_launchpadOwner != address(0), unicode"주소가 잘못되었습니다.");
        require(_mintyWay != address(0), unicode"주소가 잘못되었습니다.");
        require(_ticketPrice > 0 && _winningTickets > 0 && _tokenPool > 0, unicode"판매 조건이 잘못되었습니다.");
        require(_tokenPool % _winningTickets == 0, unicode"판매 수량이 당첨 티켓 수로 나누어떨어지지 않습니다.");
        require(
            _schedule.subscriptionStart < _schedule.subscriptionEnd &&
            _schedule.subscriptionEnd <= _schedule.ticketStart &&
            _schedule.ticketStart < _schedule.ticketEnd &&
            _schedule.ticketEnd <= _schedule.lotteryStart &&
            _schedule.lotteryStart < _schedule.lotteryEnd &&
            _schedule.lotteryEnd <= _schedule.redemptionAt,
            unicode"일정이 잘못되었습니다."
        );

        owner = msg.sender;
        tokenAddress = _tokenAddress;
        launchpadOwner = _launchpadOwner;
        mintyWay = _mintyWay;
        ticketPrice = _ticketPrice;
        winningTickets = _winningTickets;
        tokensPerTicket = _tokenPool / _winningTickets;
        targetAmount = _ticketPrice * _winningTickets;
        schedule = _schedule;
    }

    modifier during(uint start, uint end) {
        require(block.timestamp >= start && block.timestamp < end, unicode"진행 기간이 아닙니다.");
        _;
    }

    // <==  구독과 티켓 구매  ==>

    function subscription() public during(schedule.subscriptionStart, schedule.subscriptionEnd) {
        require(!subscribers[msg.sender], unicode"이미 구독 중입니다.");
        subscribers[msg.sender] = true;
        subscriberCount++;
    }

    function getSubscribers() public view returns(uint) {
        return subscriberCount;
    }

    function isSubscribe(address _sender) public view returns(bool) {
        return subscribers[_sender];
    }

    function buyTicket(uint _ticketAmount) public payable during(schedule.ticketStart, schedule.ticketEnd) {
        require(subscribers[msg.sender], unicode"구독 대상자가 아닙니다.");
        require(_ticketAmount > 0, unicode"티켓 수가 잘못되었습니다.");
        // 더 보낸 금액은 돌려줄 방법이 없으므로 정확한 금액만 받는다
        require(msg.value == ticketPrice * _ticketAmount, unicode"금액이 맞지 않습니다.");
        ticketAmount[msg.sender] += _ticketAmount;
        for (uint i = 0; i < _ticketAmount; i ++) {
            buyer.push(msg.sender);
        }
    }

    function getTicketAmount(address _sender) public view returns(uint) {
        return ticketAmount[_sender];
    }

    function getBuyer() public view returns(address[] memory) {
        return buyer;
    }

    // <==  추첨  ==>

    // 추첨은 컨트랙트 밖에서 하고 owner가 당첨 티켓 수만 입력한다.
    // 숫자가 맞는지는 검사하지만 추첨이 공정했는지는 보장하지 않는다.
    function setLotteryResult(ILotteryWinner[] calldata _winners) public during(schedule.lotteryStart, schedule.lotteryEnd) {
        require(msg.sender == owner, unicode"Owner가 아닙니다.");
        require(!isLotteryExcuted, unicode"이미 실행되었습니다.");
        require(!isCancelled(), unicode"판매가 취소되었습니다.");
        require(
            IERC20(tokenAddress).balanceOf(address(this)) >= tokensPerTicket * winningTickets,
            unicode"판매할 토큰이 부족합니다."
        );

        uint totalWins;
        for (uint i = 0; i < _winners.length; i ++) {
            address account = _winners[i].buyer;
            uint wins = _winners[i].wins;
            require(winners[account] == 0, unicode"당첨자가 중복되었습니다.");
            require(wins > 0 && wins <= ticketAmount[account], unicode"당첨 티켓 수가 잘못되었습니다.");
            winners[account] = wins;
            totalWins += wins;
        }
        require(totalWins == winningTickets, unicode"전체 당첨 티켓 수가 맞지 않습니다.");

        isLotteryExcuted = true;
    }

    // 목표만큼 팔리지 않았거나, 추첨 기간이 끝날 때까지 결과가 없으면 판매 취소
    function isCancelled() public view returns(bool) {
        if (isLotteryExcuted) return false;
        if (block.timestamp >= schedule.lotteryEnd) return true;
        return block.timestamp >= schedule.ticketEnd && buyer.length < winningTickets;
    }

    function getIsExcuted() public view returns(bool) {
        return isLotteryExcuted;
    }

    function isWinner(address _sender) public view returns(bool) {
        return winners[_sender] > 0;
    }

    function isNonWinner(address _sender) public view returns(bool) {
        return nonWinners(_sender) > 0;
    }

    // 추첨이 끝난 뒤 남은 미당첨 티켓 수
    function nonWinners(address _sender) public view returns(uint) {
        return isLotteryExcuted ? ticketAmount[_sender] - winners[_sender] : 0;
    }

    // <==  토큰 수령, 환불, 분배  ==>

    // 돈이나 토큰을 보내기 전에 상태를 먼저 바꿔 재진입과 중복 수령을 막는다

    function launchpadClaimToken() public {
        require(block.timestamp >= schedule.redemptionAt, unicode"진행 기간이 아닙니다.");
        uint wins = winners[msg.sender];
        require(wins > 0, unicode"당첨되지 않았습니다.");
        winners[msg.sender] = 0;
        ticketAmount[msg.sender] -= wins;
        _sendToken(msg.sender, wins * tokensPerTicket);
    }

    // 추첨이 끝났으면 미당첨 티켓을, 판매가 취소되었으면 모든 티켓을 환불한다
    function launchpadRefundETH() public {
        require(
            isCancelled() || (isLotteryExcuted && block.timestamp >= schedule.redemptionAt),
            unicode"진행 기간이 아닙니다."
        );
        uint refundTickets = ticketAmount[msg.sender] - winners[msg.sender];
        require(refundTickets > 0, unicode"환불받을 수 없습니다.");
        ticketAmount[msg.sender] -= refundTickets;
        _sendETH(payable(msg.sender), refundTickets * ticketPrice);
    }

    // 판매금 분배: 플랫폼 8%, 나머지는 판매자
    function redemption() public {
        require(msg.sender == owner || msg.sender == launchpadOwner, unicode"권한이 없습니다.");
        require(block.timestamp >= schedule.redemptionAt, unicode"진행 기간이 아닙니다.");
        require(isLotteryExcuted, unicode"추첨이 끝나지 않았습니다.");
        require(!isRedemptionExcuted, unicode"이미 분배되었습니다.");
        isRedemptionExcuted = true;

        uint fee = targetAmount * 8 / 100;
        _sendETH(mintyWay, fee);
        _sendETH(launchpadOwner, targetAmount - fee);
    }

    // 판매가 취소되면 맡긴 토큰을 판매자에게 돌려준다
    function returnTokens() public {
        require(msg.sender == owner || msg.sender == launchpadOwner, unicode"권한이 없습니다.");
        require(isCancelled(), unicode"판매가 취소되지 않았습니다.");
        _sendToken(launchpadOwner, IERC20(tokenAddress).balanceOf(address(this)));
    }

    function _sendETH(address payable to, uint amount) private {
        (bool success, ) = to.call{value: amount}("");
        require(success, unicode"ETH 전송이 실패했습니다.");
    }

    function _sendToken(address to, uint amount) private {
        bool success = IERC20(tokenAddress).transfer(to, amount);
        require(success, unicode"토큰 전송이 실패했습니다.");
    }
}
