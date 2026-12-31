// SPDX-License-Identifier: GPL-3.0

pragma solidity >=0.8.2 <0.9.0;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
    
interface IPointsManager {
    function addPoints(address account, uint amount) external;
}

contract MintyWay_MintMeme is ERC20, Ownable {
    bool public mintedOnce = false;
    bool public isMintable = false;
    bool public isBurnable = false;
    bool public isFreezable = false;
    bool public isBlacklistable = false;
    bool public isRecoverable = false;
    bool public isOwnerChangeable = false;

    IPointsManager public pointsManager;

    // 포인트가 쌓이지 않았을 때 남긴다
    event PointsNotAdded(address indexed account, uint amount);

    constructor(string memory name, string memory symbol, uint amout, address pointsManagerAddress)
        ERC20(name, symbol) 
        Ownable(msg.sender)
    {
        _mint(msg.sender, amout);
        pointsManager = IPointsManager(pointsManagerAddress);
        _addPoints(msg.sender, 100);
        mintedOnce = true;    
    }

    function mint(address to, uint256 amount) public onlyOwner {
        require(!mintedOnce, "Already minted"); // 총 공급량이 고정된 토큰이라 추가 발행은 할 수 없음
        _mint(to, amount);
        _addPoints(msg.sender, 20);
    }

    function burn(address from, uint256 amount) public onlyOwner {
        require(isBurnable, "Burning is disabled"); // isBurnable이 항상 false라 소각할 수 없음
        _burn(from, amount);
        _addPoints(msg.sender, 40);
    }

    // isOwnerChangeable이 항상 false라 소유권은 넘길 수 없고 포기만 할 수 있음
    function transferOwnership(address newOwner) public override onlyOwner {
        require(isOwnerChangeable, "this contract is not Owner Changeable");
        super.transferOwnership(newOwner);
    }

    function revokeOwnership() public onlyOwner {
        _transferOwnership(address(0));
    }

    // 포인트 컨트랙트에 허가되지 않았어도 토큰 기능은 멈추지 않는다
    function _addPoints(address account, uint amount) private {
        try pointsManager.addPoints(account, amount) {} catch {
            emit PointsNotAdded(account, amount);
        }
    }
}
