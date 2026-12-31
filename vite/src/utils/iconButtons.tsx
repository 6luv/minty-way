import { IconButton, Link } from "@chakra-ui/react";
import React, { MouseEvent } from "react";
import {
  TbCopy,
  TbExternalLink,
  TbBrandGithub,
  TbBrandX,
  TbBrandTelegram,
  TbBrandDiscord,
  TbFile,
  TbLink,
  TbArrowBigRight,
} from "react-icons/tb";
import { addressUrl } from "../lib/sepolia";

interface CopyAddressButtonProps {
  address: string;
  size: string;
  onCopy: (address: string) => void;
}

interface ExternalLinkButtonProps {
  href: string;
  size: string;
}

export const CopyAddressButton: React.FC<CopyAddressButtonProps> = ({
  address,
  size,
  onCopy,
}) => {
  const handleClick = (e: MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    onCopy(address);
  };

  return (
    <IconButton
      size={size}
      colorScheme="teal"
      variant="ghost"
      aria-label="Copy Address"
      borderColor="teal"
      border="1px"
      icon={<TbCopy size="20px" />}
      onClick={handleClick}
    />
  );
};

/** Etherscan의 Sepolia 화면을 연다. */
export const ExternalLinkButton: React.FC<{ address: string; size: string }> = ({
  address,
  size,
}) => {
  return (
    <IconButton
      as={Link}
      href={addressUrl(address)}
      isExternal
      aria-label="Open Link"
      icon={<TbExternalLink size="20px" />}
      variant="ghost"
      borderColor="teal"
      border="1px"
      size={size}
      colorScheme="teal"
      onClick={(e: MouseEvent) => e.stopPropagation()}
    />
  );
};

export const ExternalGithubButton: React.FC<ExternalLinkButtonProps> = ({
  href,
  size,
}) => (
  <IconButton
    as={Link}
    href={href}
    isExternal
    aria-label="Open Github"
    icon={<TbBrandGithub size="20px" />}
    variant="ghost"
    borderColor="teal"
    border="1px"
    size={size}
    colorScheme="teal"
  />
);

export const ExternalXButton: React.FC<ExternalLinkButtonProps> = ({
  href,
  size,
}) => (
  <IconButton
    as={Link}
    href={href}
    isExternal
    aria-label="Open X"
    icon={<TbBrandX size="20px" />}
    variant="ghost"
    borderColor="teal"
    border="1px"
    size={size}
    colorScheme="teal"
  />
);

export const ExternalTelegramButton: React.FC<ExternalLinkButtonProps> = ({
  href,
  size,
}) => (
  <IconButton
    as={Link}
    href={href}
    isExternal
    aria-label="Open Telegram"
    icon={<TbBrandTelegram size="20px" />}
    variant="ghost"
    borderColor="teal"
    border="1px"
    size={size}
    colorScheme="teal"
  />
);

export const ExternalDiscordButton: React.FC<ExternalLinkButtonProps> = ({
  href,
  size,
}) => (
  <IconButton
    as={Link}
    href={href}
    isExternal
    aria-label="Open Discord"
    icon={<TbBrandDiscord size="20px" />}
    variant="ghost"
    borderColor="teal"
    border="1px"
    size={size}
    colorScheme="teal"
  />
);

export const ExternalWhitepaperButton: React.FC<ExternalLinkButtonProps> = ({
  href,
  size,
}) => (
  <IconButton
    as={Link}
    href={href}
    isExternal
    aria-label="Open Whitepaper"
    icon={<TbFile size="20px" />}
    variant="ghost"
    borderColor="teal"
    border="1px"
    size={size}
    colorScheme="teal"
  />
);

export const ExternalWebsiterButton: React.FC<ExternalLinkButtonProps> = ({
  href,
  size,
}) => (
  <IconButton
    as={Link}
    href={href}
    isExternal
    aria-label="Open Website"
    icon={<TbLink size="20px" />}
    variant="ghost"
    borderColor="teal"
    border="1px"
    size={size}
    colorScheme="teal"
  />
);

export const ExternalRightArrowButton: React.FC<ExternalLinkButtonProps> = ({
  href,
  size,
}) => (
  <IconButton
    as={Link}
    href={href}
    aria-label="Open Website"
    icon={<TbArrowBigRight size="20px" />}
    variant="ghost"
    borderColor="teal"
    border="1px"
    size={size}
    colorScheme="teal"
  />
);
