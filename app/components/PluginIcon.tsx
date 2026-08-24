import styled from "styled-components";
import GoogleIcon from "~/components/Icons/GoogleIcon";
import { PetsoIcon } from "~/components/Icons/PetsoIcon";

type Props = {
  /** The ID of the plugin to render an Icon for. */
  id: string;
  /** The size of the icon. */
  size?: number;
  /** The color of the icon. */
  color?: string;
};
/**
 * Renders a local icon for an authentication provider.
 *
 * @param props - authentication provider icon options.
 * @returns the provider icon in a consistently sized container.
 */
function PluginIcon({ id, color, size = 24 }: Props) {
  const Icon = id === "google" ? GoogleIcon : PetsoIcon;

  return (
    <IconPosition>
      <Icon size={size} color={color} />
    </IconPosition>
  );
}

const IconPosition = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 24px;
  height: 24px;
`;

export default PluginIcon;
