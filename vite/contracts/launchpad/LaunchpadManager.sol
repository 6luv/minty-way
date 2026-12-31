// SPDX-License-Identifier: GPL-3.0

pragma solidity >=0.8.2 <0.9.0;

import "@openzeppelin/contracts/access/Ownable.sol";

// 등록과 삭제는 owner만 할 수 있다
contract LaunchpadManager is Ownable {
    mapping(address => address) launchpadList;
    address[] public tokenAddressList;

    constructor() Ownable(msg.sender) {}

    function addLaunchpad(address _tokenAddress, address _launchpadAddress) public onlyOwner {
        require(_tokenAddress != address(0) && _launchpadAddress != address(0), unicode"주소가 잘못되었습니다.");
        require(launchpadList[_tokenAddress] == address(0), unicode"이미 런치패드가 진행 중입니다.");
        launchpadList[_tokenAddress] = _launchpadAddress;
        tokenAddressList.push(_tokenAddress);
    }

    function getLaunchpad(address _tokenAddress) public view returns(address) {
        return launchpadList[_tokenAddress];
    }

    function getLaunchpadList() public view returns(address[] memory) {
        address[] memory launchpadAddress = new address[](tokenAddressList.length);
        for (uint i = 0; i < tokenAddressList.length; i ++) {
            launchpadAddress[i] = launchpadList[tokenAddressList[i]];
        }
        return launchpadAddress;
    }

    function deleteLaunchpadList() public onlyOwner {
        for (uint i = 0; i < tokenAddressList.length; i ++) {
            delete launchpadList[tokenAddressList[i]];
        }
        delete tokenAddressList; 
    }
}