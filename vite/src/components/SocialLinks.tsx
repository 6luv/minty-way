import { FC } from "react";
import { SocialLink, SocialLinkType } from "../api/types";
import {
  ExternalDiscordButton,
  ExternalGithubButton,
  ExternalTelegramButton,
  ExternalWebsiterButton,
  ExternalWhitepaperButton,
  ExternalXButton,
} from "../utils/iconButtons";
import { isHttpsUrl } from "../utils/isHttpsUrl";

const buttons: Record<SocialLinkType, typeof ExternalGithubButton> = {
  website: ExternalWebsiterButton,
  whitepaper: ExternalWhitepaperButton,
  github: ExternalGithubButton,
  x: ExternalXButton,
  telegram: ExternalTelegramButton,
  discord: ExternalDiscordButton,
};

const SocialLinks: FC<{ links: SocialLink[]; size: string }> = ({
  links,
  size,
}) => (
  <>
    {links
      .filter(({ url }) => isHttpsUrl(url))
      .map(({ type, url }) => {
        const LinkButton = buttons[type];
        return <LinkButton key={type} href={url} size={size} />;
      })}
  </>
);

export default SocialLinks;
