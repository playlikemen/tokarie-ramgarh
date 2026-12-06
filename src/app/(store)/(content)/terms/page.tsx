import type { Metadata } from "next";
import {
  ContentPageView,
  getContentMetadata,
} from "@/components/store/content-page-view";

export async function generateMetadata(): Promise<Metadata> {
  return getContentMetadata("terms");
}

export default function TermsPage() {
  return <ContentPageView slug="terms" />;
}
