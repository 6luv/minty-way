// SPDX-License-Identifier: GPL-3.0

pragma solidity >=0.8.2 <0.9.0;

interface IERC20 {
    function transfer(address recipient, uint256 amount) external returns (bool);
}

contract Launchpad {
    address public tokenAddress;
    uint public participants;

    constructor(address _tokenAddress) {
        tokenAddress = _tokenAddress;
        participants = 0;
    }

    mapping(address => uint) ticketAmount;
    mapping(address => bool) public winners;
    mapping(address => bool) public nonWinners;
    mapping(address => bool) public subscribers;

    mapping(address => uint) scores;
    address[] buyer;

    function subscription() public {
        require(!subscribers[msg.sender], unicode"이미 구독 중입니다.");
        subscribers[msg.sender] = true;
        participants++;
    }

    function getParticipants() public view returns(uint) {
        return participants;
    }

    function buyTicket(uint _ticketPrice, uint _ticketAmount) public payable {
        require(msg.value >= _ticketPrice * _ticketAmount, unicode"금액이 부족합니다.");
        ticketAmount[msg.sender] += _ticketAmount;
        for (uint i = 0; i < _ticketAmount; i ++) {
            buyer.push(msg.sender);
        }
    }

    function getTicketAmount() public view returns(uint) {
        return ticketAmount[msg.sender];
    }

    function getBuyer() public view returns(address[] memory) {
        return buyer;
    }

    function getWinners(address[] calldata _winners) public {
        for (uint i = 0; i < _winners.length; i ++) {
            winners[_winners[i]] = true;
        }
    }

    function claim() public {
        require(winners[msg.sender], unicode"당첨되지 않았습니다.");
        IERC20 token = IERC20(tokenAddress);
        bool success = token.transfer(msg.sender, ticketAmount[msg.sender]); // 수정
        require(success, unicode"토큰 전송이 실패했습니다.");
        ticketAmount[msg.sender] = 0;
    }

    function refund() public {
        require(!winners[msg.sender], unicode"환불받을 수 없습니다.");
        require(ticketAmount[msg.sender] == 0, unicode"구매한 티켓이 없습니다.");
        payable(msg.sender).transfer(ticketAmount[msg.sender]); // 수정
        ticketAmount[msg.sender] = 0;
    }
}