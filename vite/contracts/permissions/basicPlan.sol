// SPDX-License-Identifier: GPL-3.0

pragma solidity >=0.8.2 <0.9.0;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/extensions/AccessControlEnumerable.sol";
import "@openzeppelin/contracts/utils/structs/EnumerableSet.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

interface IPointsManager {
    function addPoints(address account, uint amount) external;
}

contract MintyWay_MintBasic is ERC20, AccessControlEnumerable, Ownable {
    using EnumerableSet for EnumerableSet.AddressSet;

    bytes32 public constant MINTER_ROLE = keccak256("MINTER_ROLE");
    bytes32 public constant BURNER_ROLE = keccak256("BURNER_ROLE");

    bool public isMintable = true;
    bool public isBurnable = true;
    bool public isFreezable = false;
    bool public isBlacklistable = false;
    bool public isRecoverable = false;    
    bool public isOwnerChangeable = true;

    IPointsManager public pointsManager;

    constructor(string memory name, string memory symbol, uint amout, address pointsManagerAddress)
        ERC20(name, symbol) 
        Ownable(msg.sender)
    {
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _mint(msg.sender, amout);
        pointsManager = IPointsManager(pointsManagerAddress);
        pointsManager.addPoints(msg.sender, 300);
        addMinter(msg.sender);
        addBurner(msg.sender);
    }


    function mint(address to, uint256 amount) public onlyRole(MINTER_ROLE) {
        require(isMintable, "Minting is disabled");
        _mint(to, amount);
        pointsManager.addPoints(msg.sender, 20);
    }


    function burn(address from, uint256 amount) public onlyRole(BURNER_ROLE) {
        require(isBurnable, "Burning is disabled");
        _burn(from, amount);
        pointsManager.addPoints(msg.sender, 40);
    }

    function transferOwnership(address newOwner) public override onlyOwner {
        require(isOwnerChangeable = true, "this contract is not Owner Changeable");
        if (newOwner == address(0)) {
            revert OwnableInvalidOwner(address(0));
        }
        _transferOwnership(newOwner);
    }

    function addMinter(address account) public onlyOwner {
        grantRole(MINTER_ROLE, account);
        pointsManager.addPoints(msg.sender, 100);
    }

    function addBurner(address account) public onlyOwner {
        grantRole(BURNER_ROLE, account);
        pointsManager.addPoints(msg.sender, 100);
    }


    function removeMinter(address account) public onlyOwner {
        revokeRole(MINTER_ROLE, account);
        pointsManager.addPoints(msg.sender, 100);
    }

    function removeBurner(address account) public onlyOwner {
        revokeRole(BURNER_ROLE, account);
        pointsManager.addPoints(msg.sender, 100);
    }

    modifier revokeRoleAndDisable(bytes32 role, bool storageFlag) {

        uint256 roleCount = getRoleMemberCount(role);
        for (uint256 i = 0; i < roleCount; i++) {
            address member = getRoleMember(role, 0);
            revokeRole(role, member);
        }
        
        _revokeRole(DEFAULT_ADMIN_ROLE, address(this));
        _revokeRole(role, address(this));
        _setRoleAdmin(role, 0x00);
        storageFlag = false;
        pointsManager.addPoints(msg.sender, 300);
        _;
    }

    function revokeMinter() public onlyOwner revokeRoleAndDisable(MINTER_ROLE, isMintable) {}
    function revokeBurner() public onlyOwner revokeRoleAndDisable(BURNER_ROLE, isBurnable) {}

    function revokeOwnership() public onlyOwner {
    _transferOwnership(address(0));
    isOwnerChangeable = false;
    }
}
