// SPDX-License-Identifier: GPL-3.0

pragma solidity >=0.8.2 <0.9.0;

import "@openzeppelin/contracts/access/Ownable.sol";

// 포인트는 owner와 owner가 허가한 컨트랙트만 바꿀 수 있다
contract PointsManager is Ownable {
    mapping(address => uint) private pointsBalance;
    mapping(address => bool) public isAuthorized;

    event AuthorizationChanged(address indexed caller, bool authorized);

    constructor() Ownable(msg.sender) {}

    modifier onlyAuthorized() {
        require(msg.sender == owner() || isAuthorized[msg.sender], "Not authorized");
        _;
    }

    // 이미 배포된 토큰의 코드를 확인한 뒤 허가한다.
    // 배포 전 주소를 허가하면 그 주소에 다른 코드를 올려 포인트를 만들 수 있다.
    function setAuthorized(address caller, bool authorized) public onlyOwner {
        require(!authorized || caller.code.length > 0, "Not a contract");
        isAuthorized[caller] = authorized;
        emit AuthorizationChanged(caller, authorized);
    }

    function addPoints(address account, uint amount) public onlyAuthorized {
        pointsBalance[account] += amount;
    }

    function deductPoints(address account, uint amount) public onlyAuthorized {
        require(pointsBalance[account] >= amount, "Insufficient points");
        pointsBalance[account] -= amount;
    }
    
    function getPoints(address account) public view returns (uint) {
        return pointsBalance[account];
    }
}
