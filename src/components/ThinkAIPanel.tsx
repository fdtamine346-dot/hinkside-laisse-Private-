import { ThinkAIPanelClient } from "./ThinkAIPanelClient";

/** ThinkAI n'apparaît que si une clé d'IA est configurée (sinon le bloc est masqué partout). */
export const aiEnabled = () => Boolean(process.env.ANTHROPIC_API_KEY);

export function ThinkAIPanel(props: React.ComponentProps<typeof ThinkAIPanelClient>) {
  if (!aiEnabled()) return null;
  return <ThinkAIPanelClient {...props} />;
}
