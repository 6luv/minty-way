// SPDX-License-Identifier: GPL-3.0

pragma solidity >=0.8.2 <0.9.0;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/extensions/AccessControlEnumerable.sol";
import "@openzeppelin/contracts/utils/structs/EnumerableSet.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

    // 포인트 관리하는 컨트랙트
    interface IPointsManager {
        function addPoints(address account, uint amount) external;
    }

contract MintyWay_MintPro is ERC20, AccessControlEnumerable, Ownable {
    using EnumerableSet for EnumerableSet.AddressSet;

    // 역할 정의하기
    bytes32 public constant MINTER_ROLE = keccak256("MINTER_ROLE");
    bytes32 public constant BURNER_ROLE = keccak256("BURNER_ROLE");
    bytes32 public constant FREEZER_ROLE = keccak256("FREEZER_ROLE");
    bytes32 public constant BLACKLIST_MANAGER_ROLE = keccak256("BLACKLIST_MANAGER_ROLE");
    bytes32 public constant RECOVER_ROLE = keccak256("RECOVER_ROLE");

    // 상태 변수
    EnumerableSet.AddressSet private frozenAccounts;
    EnumerableSet.AddressSet private blacklistedAccounts;
    bool public isMintable = true;
    bool public isBurnable = true;
    bool public isFreezable = true;
    bool public isBlacklistable = true;
    bool public isRecoverable = true;
    bool public isOwnerChangeable = true;

    // 포인트 관리 컨트랙트 주소 저장하는 상태변수
    IPointsManager public pointsManager;

    // 포인트가 쌓이지 않았을 때 남긴다
    event PointsNotAdded(address indexed account, uint amount);

    // 기능을 없애 다시 부여할 수 없는 역할
    mapping(bytes32 => bool) public isRoleDisabled;

    // 생성자: 이름, 심볼, 수량
    // 기본 관리자= msg.sender
    // 기본적으로 토큰을 만든 계정은 모든 권한을 가지고 있음
    constructor(string memory name, string memory symbol, uint amount, address pointsManagerAddress)
        ERC20(name, symbol) 
        Ownable(msg.sender)
    {
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _mint(msg.sender, amount);
        pointsManager = IPointsManager(pointsManagerAddress);
        _addPoints(msg.sender, 500); // 나머지 500점은 초기 역할 부여 5개 함수에서 저절로 부여 됨
        addMinter(msg.sender);
        addBurner(msg.sender);
        addFreezer(msg.sender);
        addBlacklistManager(msg.sender);
        addRecoverer(msg.sender);
    }


    // 민트 함수: MINTER_ROLE만 가능
    function mint(address to, uint256 amount) public onlyRole(MINTER_ROLE) {
        require(isMintable, "Minting is disabled");
        _mint(to, amount);
        _addPoints(msg.sender, 20);
    }

    // 번 함수: BURNER_ROLE만 가능
    function burn(address from, uint256 amount) public onlyRole(BURNER_ROLE) {
        require(isBurnable, "Burning is disabled");
        _burn(from, amount);
        _addPoints(msg.sender, 40);
    }

    // 계정 동결 함수: FREEZER_ROLE만 가능
    function freezeAccount(address account) public onlyRole(FREEZER_ROLE) {
        require(!frozenAccounts.contains(account), "Account is already frozen");
        require(isFreezable, "Freezing is disabled");
        frozenAccounts.add(account);
    }

    // 계정 동결 해제 함수: FREEZER_ROLE만 가능
    function unfreezeAccount(address account) public onlyRole(FREEZER_ROLE) {
        require(frozenAccounts.contains(account), "Account is not frozen");
        frozenAccounts.remove(account);
    }

    // 계정 동결 확인 함수 : 누구나 가능
    function checkFrozen(address account) public view returns (bool) {
        return frozenAccounts.contains(account);
    }

    // 블랙리스트 추가 함수: BLACKLIST_MANAGER_ROLE만 가능
    function addToBlacklist(address account) public onlyRole(BLACKLIST_MANAGER_ROLE) {
        require(!blacklistedAccounts.contains(account), "Account is already blacklisted");
        require(isBlacklistable, "Blacklist is disabled");
        blacklistedAccounts.add(account);
    }

    // 블랙리스트 제거 함수: BLACKLIST_MANAGER_ROLE만 가능
    function removeFromBlacklist(address account) public onlyRole(BLACKLIST_MANAGER_ROLE) {
        require(blacklistedAccounts.contains(account), "Account is not blacklisted");
        blacklistedAccounts.remove(account);
    }

    // 블랙리스트 확인 함수 : 누구나 가능
    function checkBlacklisted(address account) public view returns (bool) {
        return blacklistedAccounts.contains(account);
    }

    // 토큰 복구 함수: RECOVER_ROLE만 가능
    // 동결되거나 블랙리스트에 오른 계정에서도 옮길 수 있도록 아래 _update의 검사를 거치지 않는다
    function recover(address from, address to, uint256 amount) public onlyRole(RECOVER_ROLE) {
        require(isRecoverable, "Recovery is disabled");
        require(from != address(0) && to != address(0), "Invalid address"); // 0 주소는 발행이나 소각이 된다
        super._update(from, to, amount);
    }

    // 전송, 위임 전송, 발행이 모두 거치는 곳에서 동결과 블랙리스트를 확인하는 함수
    function _update(address from, address to, uint256 amount) internal override {
        // 소각은 관리자의 기능이므로 동결된 계정에서도 가능
        if (to != address(0)) {
            require(!frozenAccounts.contains(from), "Sender account is frozen"); // 프리즈는 보내는 사람만
            require(!blacklistedAccounts.contains(from), "Sender account is blacklisted");
            require(!blacklistedAccounts.contains(to), "Recipient account is blacklisted");
        }
        super._update(from, to, amount);
    }

    // 블랙리스트에 오른 계정이 전에 받은 승인으로 남의 토큰을 옮기는 것도 막는다
    function transferFrom(address from, address to, uint256 amount) public override returns (bool) {
        require(!blacklistedAccounts.contains(msg.sender), "Spender account is blacklisted");
        return super.transferFrom(from, to, amount);
    }


    // <==  여기부터 ROLE 관련 함수들  ==>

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
            _moveRole(FREEZER_ROLE, previousOwner, newOwner);
            _moveRole(BLACKLIST_MANAGER_ROLE, previousOwner, newOwner);
            _moveRole(RECOVER_ROLE, previousOwner, newOwner);
        }
        if (newOwner != address(0)) {
            _grantRole(DEFAULT_ADMIN_ROLE, newOwner);
        }

        if (newOwner == address(0) && (frozenAccounts.length() > 0 || blacklistedAccounts.length() > 0)) {
            // 풀어줄 사람이 없으면 계정이 영구히 묶인다
            require(frozenAccounts.length() == 0 || getRoleMemberCount(FREEZER_ROLE) > 0, "Frozen accounts remain");
            require(blacklistedAccounts.length() == 0 || getRoleMemberCount(BLACKLIST_MANAGER_ROLE) > 0, "Blacklisted accounts remain");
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

    // 역할 추가 함수: 오너만 호출 가능
    function addMinter(address account) public onlyOwner {
        grantRole(MINTER_ROLE, account);
        _addPoints(msg.sender, 100);
    }

    function addBurner(address account) public onlyOwner {
        grantRole(BURNER_ROLE, account);
        _addPoints(msg.sender, 100);
    }

    function addFreezer(address account) public onlyOwner {
        grantRole(FREEZER_ROLE, account);
        _addPoints(msg.sender, 100);
    }

    function addBlacklistManager(address account) public onlyOwner {
        grantRole(BLACKLIST_MANAGER_ROLE, account);
        _addPoints(msg.sender, 100);
    }

    function addRecoverer(address account) public onlyOwner {
        grantRole(RECOVER_ROLE, account);
        _addPoints(msg.sender, 100);
    }

    // 역할 제거 함수: 오너만 호출 가능
    function removeMinter(address account) public onlyOwner {
        revokeRole(MINTER_ROLE, account);
        _addPoints(msg.sender, 100);
    }

    function removeBurner(address account) public onlyOwner {
        revokeRole(BURNER_ROLE, account);
        _addPoints(msg.sender, 100);
    }

    function removeFreezer(address account) public onlyOwner {
        revokeRole(FREEZER_ROLE, account);
        _addPoints(msg.sender, 100);
    }

    function removeBlacklistManager(address account) public onlyOwner {
        revokeRole(BLACKLIST_MANAGER_ROLE, account);
        _addPoints(msg.sender, 100);
    }

    function removeRecoverer(address account) public onlyOwner {
        revokeRole(RECOVER_ROLE, account);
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

    // MINT, BURN, FREEZE, BLACKLIST, RECOVER 기능을 없애는 함수
    function revokeMinter() public onlyOwner {
        isMintable = false;
        _disableRole(MINTER_ROLE);
    }

    function revokeBurner() public onlyOwner {
        isBurnable = false;
        _disableRole(BURNER_ROLE);
    }

    function revokeFreezer() public onlyOwner {
        require(frozenAccounts.length() == 0, "Frozen accounts remain"); // 풀어줄 사람이 없어지는 것을 막음
        isFreezable = false;
        _disableRole(FREEZER_ROLE);
    }

    function revokeBlacklistManager() public onlyOwner {
        require(blacklistedAccounts.length() == 0, "Blacklisted accounts remain");
        isBlacklistable = false;
        _disableRole(BLACKLIST_MANAGER_ROLE);
    }

    function revokeRecoverer() public onlyOwner {
        isRecoverable = false;
        _disableRole(RECOVER_ROLE);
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
