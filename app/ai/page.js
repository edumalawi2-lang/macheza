import ModulePage from "@/components/ModulePage";
import AiChat from "@/components/AiChat";

export default function AiPage() {
  return <ModulePage active="/ai" title="AI assistant" description="Ask questions and brainstorm with Gemini."><AiChat /></ModulePage>;
}
