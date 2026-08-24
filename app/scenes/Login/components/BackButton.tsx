import { BackIcon } from "outline-icons";
import { useTranslation } from "react-i18next";
import styled from "styled-components";
import type { Config } from "~/stores/AuthStore";
type Props = {
  config?: Config;
  onBack?: () => void;
};
export function BackButton({ onBack }: Props) {
  const { t } = useTranslation();
  if (onBack) {
    return (
      <Link onClick={onBack}>
        <BackIcon /> {t("Back")}
      </Link>
    );
  }
  return null;
}
const Link = styled.a`
  display: flex;
  align-items: center;
  color: inherit;
  padding: 32px;
  font-weight: 500;
  position: absolute;

  svg {
    transition: transform 100ms ease-in-out;
  }

  &:hover {
    svg {
      transform: translateX(-4px);
    }
  }
`;
