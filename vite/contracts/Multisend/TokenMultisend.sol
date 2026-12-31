// SPDX-License-Identifier: GPL-3.0

pragma solidity >=0.8.2 <0.9.0;

import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

// 승인받은 토큰을 여러 주소로 한 번에 보낸다. 하나라도 실패하면 모두 취소된다.
// 보내는 사람은 항상 호출한 사람이므로, 남이 승인한 토큰은 옮길 수 없다.
contract TokenMultisend {
    using SafeERC20 for IERC20;

    uint public constant MAX_RECIPIENTS = 100;

    function send(IERC20 token, address[] calldata recipients, uint[] calldata amounts) external {
        require(recipients.length == amounts.length, unicode"주소와 수량의 개수가 다릅니다.");
        require(
            recipients.length > 0 && recipients.length <= MAX_RECIPIENTS,
            unicode"주소는 1개부터 100개까지 보낼 수 있습니다."
        );
        for (uint i = 0; i < recipients.length; i++) {
            token.safeTransferFrom(msg.sender, recipients[i], amounts[i]);
        }
    }
}
