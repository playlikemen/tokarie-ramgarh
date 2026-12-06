import type { Metadata } from "next";
import {
  ContentPageView,
  getContentMetadata,
} from "@/components/store/content-page-view";

export async function generateMetadata(): Promise<Metadata> {
  return getContentMetadata("faq");
}

export default function FaqPage() {
  return <ContentPageView slug="faq" />;
}
