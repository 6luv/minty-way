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

    // 포인트가 쌓이지 않았을 때 남긴다
    event PointsNotAdded(address indexed account, uint amount);

    // 기능을 없애 다시 부여할 수 없는 역할
    mapping(bytes32 => bool) public isRoleDisabled;

    constructor(string memory name, string memory symbol, uint amout, address pointsManagerAddress)
        ERC20(name, symbol) 
        Ownable(msg.sender)
    {
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _mint(msg.sender, amout);
        pointsManager = IPointsManager(pointsManagerAddress);
        _addPoints(msg.sender, 300);
        addMinter(msg.sender);
        addBurner(msg.sender);
    }


    function mint(address to, uint256 amount) public onlyRole(MINTER_ROLE) {
        require(isMintable, "Minting is disabled");
        _mint(to, amount);
        _addPoints(msg.sender, 20);
    }


    function burn(address from, uint256 amount) public onlyRole(BURNER_ROLE) {
        require(isBurnable, "Burning is disabled");
        _burn(from, amount);
        _addPoints(msg.sender, 40);
    }

    function transferOwnership(address newOwner) public override onlyOwner {
        require(isOwnerChangeable, "this contract is not Owner Changeable");
        super.transferOwnership(newOwner);
    }

    // 소유권이 바뀌는 모든 경로에서 관리자 권한과 이전 소유자의 역할을 함께 옮긴다
    function _transferOwnership(address newOwner) internal override {
        address previousOwner = owner();
        super._transferOwnership(newOwner);

        if (previousOwner != address(0)) {
            _revokeRole(DEFAULT_ADMIN_ROLE, previousOwner);
            _moveRole(MINTER_ROLE, previousOwner, newOwner);
            _moveRole(BURNER_ROLE, previousOwner, newOwner);
        }
        if (newOwner != address(0)) {
            _grantRole(DEFAULT_ADMIN_ROLE, newOwner);
        }
    }

    function _moveRole(bytes32 role, address from, address to) private {
        if (_revokeRole(role, from) && to != address(0)) {
            _grantRole(role, to);
        }
    }

    // 없앤 역할은 다시 부여할 수 없고, 관리자 권한은 소유자만 가질 수 있다
    function _grantRole(bytes32 role, address account) internal override returns (bool) {
        require(!isRoleDisabled[role], "Role is disabled");
        require(role != DEFAULT_ADMIN_ROLE || account == owner(), "Admin must be the owner");
        return super._grantRole(role, account);
    }

    // 포인트 컨트랙트에 허가되지 않았어도 토큰 기능은 멈추지 않는다
    function _addPoints(address account, uint amount) private {
        try pointsManager.addPoints(account, amount) {} catch {
            emit PointsNotAdded(account, amount);
        }
    }

    function addMinter(address account) public onlyOwner {
        grantRole(MINTER_ROLE, account);
        _addPoints(msg.sender, 100);
    }

    function addBurner(address account) public onlyOwner {
        grantRole(BURNER_ROLE, account);
        _addPoints(msg.sender, 100);
    }


    function removeMinter(address account) public onlyOwner {
        revokeRole(MINTER_ROLE, account);
        _addPoints(msg.sender, 100);
    }

    function removeBurner(address account) public onlyOwner {
        revokeRole(BURNER_ROLE, account);
        _addPoints(msg.sender, 100);
    }

    // 역할을 가진 계정을 모두 제거하고 다시 부여할 수 없게 한다
    function _disableRole(bytes32 role) private {
        require(!isRoleDisabled[role], "Role is disabled");
        while (getRoleMemberCount(role) > 0) {
            _revokeRole(role, getRoleMember(role, 0));
        }
        isRoleDisabled[role] = true;
        _addPoints(msg.sender, 300);
    }

    function revokeMinter() public onlyOwner {
        isMintable = false;
        _disableRole(MINTER_ROLE);
    }

    function revokeBurner() public onlyOwner {
        isBurnable = false;
        _disableRole(BURNER_ROLE);
    }

    // 소유권 제거
    function revokeOwnership() public onlyOwner {
        isOwnerChangeable = false;
        _transferOwnership(address(0));
    }

    function renounceOwnership() public override onlyOwner {
        revokeOwnership();
    }
}
