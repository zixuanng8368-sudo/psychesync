import { ExternalLink, FileText, Video } from "lucide-react";
import { parseVideoEmbedUrl } from "@/lib/storage/resource-path";
import type { ResourceType } from "@/type/resource";

interface ResourceMediaViewProps {
  resourceType: ResourceType;
  fileUrl: string | null;
  title: string;
}

export default function ResourceMediaView({
  resourceType,
  fileUrl,
  title,
}: Readonly<ResourceMediaViewProps>) {
  if (!fileUrl) return null;

  if (resourceType === "VIDEO") {
    const embedUrl = parseVideoEmbedUrl(fileUrl);
    return (
      <div className="rounded-xl border bg-card p-6 shadow-sm space-y-3">
        <div className="flex items-center gap-2">
          <Video className="h-4 w-4 text-primary" />
          <h2 className="text-base font-semibold">Video Resource</h2>
        </div>

        {embedUrl ? (
          <div className="relative aspect-video w-full overflow-hidden rounded-lg border bg-black">
            <iframe
              src={embedUrl}
              title={title}
              className="h-full w-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        ) : (
          <a
            href={fileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
          >
            <ExternalLink className="h-4 w-4" />
            Watch External Video
          </a>
        )}
      </div>
    );
  }

  if (resourceType === "LINK") {
    return (
      <div className="rounded-xl border bg-card p-4 shadow-sm">
        <h2 className="text-base font-semibold">External Resource Link</h2>
        <a
          href={fileUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline break-all"
        >
          <ExternalLink className="h-4 w-4 shrink-0" />
          {fileUrl}
        </a>
      </div>
    );
  }

  return (
    <div className="rounded-xl border bg-card p-4 shadow-sm">
      <div className="flex items-center gap-2">
        <FileText className="h-4 w-4 text-primary" />
        <h2 className="text-base font-semibold">Attached File</h2>
      </div>
      <a
        href={fileUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-2 inline-flex items-center text-sm font-medium text-primary hover:underline"
      >
        Download / View Attachment
      </a>
    </div>
  );
}
