import type { Metadata } from "next";
import {
  ContentPageView,
  getContentMetadata,
} from "@/components/store/content-page-view";

export async function generateMetadata(): Promise<Metadata> {
  return getContentMetadata("privacy");
}

export default function PrivacyPage() {
  return <ContentPageView slug="privacy" />;
}
