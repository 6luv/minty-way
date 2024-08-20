// SPDX-License-Identifier: GPL-3.0

pragma solidity >=0.8.2 <0.9.0;

contract PresaleManager {
    
    mapping(address => address) presaleList;
    address[] tokenAddressList;

    function addPresale(address _tokenAddress, address _presaleAddress) public {
        require(presaleList[_tokenAddress] == address(0), unicode"이미 프리세일이 진행 중입니다.");
        presaleList[_tokenAddress] = _presaleAddress;
        tokenAddressList.push(_tokenAddress);
    }

    function getPresale(address _tokenAddress) public view returns(address) {
        return presaleList[_tokenAddress];
    }

    function getPresaleList() public view returns(address[] memory) {
        address[] memory presaleAddress = new address[](tokenAddressList.length);
        for (uint i = 0; i < tokenAddressList.length; i ++) {
            presaleAddress[i] = presaleList[tokenAddressList[i]];
        }
        return presaleAddress;
    } 
}