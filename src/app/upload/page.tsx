import { isMock } from "@/lib/api";
import { AppShell } from "@/components/nav";
import { UploadZone } from "@/components/upload-zone";
export default function Upload() {
  return <AppShell title="Upload a paper"><p className="mb-6 text-silver">Choose a text-based PDF.{isMock && " In this demo the file is checked in your browser only."}</p><UploadZone /></AppShell>;
}
