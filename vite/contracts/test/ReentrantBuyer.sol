// SPDX-License-Identifier: GPL-3.0

pragma solidity >=0.8.2 <0.9.0;

interface ILaunchpad {
    function subscription() external;
    function buyTicket(uint amount) external payable;
    function launchpadRefundETH() external;
}

// 테스트 전용: 환불을 받는 도중 다시 환불을 요청하는 공격자
contract ReentrantBuyer {
    ILaunchpad private launchpad;
    bool public reentered;

    constructor(address target) {
        launchpad = ILaunchpad(target);
    }

    function subscribe() external {
        launchpad.subscription();
    }

    function buy(uint amount) external payable {
        launchpad.buyTicket{value: msg.value}(amount);
    }

    function refund() external {
        launchpad.launchpadRefundETH();
    }

    receive() external payable {
        try launchpad.launchpadRefundETH() {
            reentered = true;
        } catch {}
    }
}
