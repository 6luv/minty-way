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

    constructor(string memory name, string memory symbol, uint amout, address pointsManagerAddress)
        ERC20(name, symbol) 
        Ownable(msg.sender)
    {
        _mint(msg.sender, amout);
        pointsManager = IPointsManager(pointsManagerAddress);
        pointsManager.addPoints(msg.sender, 100);
        mintedOnce = true;    
    }

    function mint(address to, uint256 amount) public onlyOwner {
        require(mintedOnce = false);
        _mint(to, amount);
        pointsManager.addPoints(msg.sender, 20);
    }

    function burn(address from, uint256 amount) public onlyOwner {
        _burn(from, amount);
        pointsManager.addPoints(msg.sender, 40);
    }

    function transferOwnership(address newOwner) public override onlyOwner {
        require(isOwnerChangeable = true, "this contract is not Owner Changeable");
    }

    function revokeOwnership() public onlyOwner {
        _transferOwnership(address(0));
        isOwnerChangeable = false;
    }

}