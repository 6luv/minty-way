import { IconButton, Link } from "@chakra-ui/react";
import React from "react";
import { TbCopy, TbExternalLink } from "react-icons/tb";

interface CopyAddressButtonProps {
  address: string;
  onCopy: (address: string) => void;
}

interface ExternalLinkButtonProps {
  href: string;
}

export const CopyAddressButton: React.FC<CopyAddressButtonProps> = ({
  address,
  onCopy,
}) => (
  <IconButton
    size="sm"
    colorScheme="teal"
    variant="ghost"
    aria-label="Copy Address"
    borderColor="teal"
    border="1px"
    icon={<TbCopy />}
    onClick={() => onCopy(address)}
  />
);

export const ExternalLinkButton: React.FC<ExternalLinkButtonProps> = ({
  href,
}) => (
  <Link href={href} isExternal>
    <IconButton
      aria-label="Open Link"
      icon={<TbExternalLink />}
      variant="ghost"
      borderColor="teal"
      border="1px"
      size="sm"
      colorScheme="teal"
    />
  </Link>
);
