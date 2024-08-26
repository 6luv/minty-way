// SPDX-License-Identifier: GPL-3.0

pragma solidity >=0.8.2 <0.9.0;

contract PointsManager {
    mapping(address => uint) private pointsBalance;

    function addPoints(address account, uint amount) public {
        pointsBalance[account] += amount;
    }

    function deductPoints(address account, uint amount) public {
        require(pointsBalance[account] >= amount, "Insufficient points");
        pointsBalance[account] -= amount;
    }
    
    function getPoints(address account) public view returns (uint) {
        return pointsBalance[account];
    }
}
