import ModulePage from "@/components/ModulePage";
import MediaVault from "@/components/MediaVault";

export default function MediaPage() {
  return (
    <ModulePage active="/media" title="Media vault" description="Files and media saved on this device.">
      <MediaVault />
    </ModulePage>
  );
}
