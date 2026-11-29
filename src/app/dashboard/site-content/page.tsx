import MediaEditor from "./MediaEditor";
import FinishingEditor from "./FinishingEditor";
import { requirePageRole, ROLE } from "@/lib/auth";
import { readPublicSiteContent, siteCopyGroups } from "@/lib/public-site";
import EditorialEditor from "./EditorialEditor";
import SiteContentEditor from "./SiteContentEditor";

export const dynamic = "force-dynamic";

export default async function SiteContentPage() {
  await requirePageRole([ROLE.GENERAL_MANAGER]);
  const content = await readPublicSiteContent();
  return <><SiteContentEditor initialContent={content} groups={siteCopyGroups} /><EditorialEditor/><FinishingEditor/><MediaEditor/></>;
}
