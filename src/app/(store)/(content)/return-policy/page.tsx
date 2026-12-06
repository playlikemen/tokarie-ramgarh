import type { Metadata } from "next";
import {
  ContentPageView,
  getContentMetadata,
} from "@/components/store/content-page-view";

export async function generateMetadata(): Promise<Metadata> {
  return getContentMetadata("return-policy");
}

export default function ReturnPolicyPage() {
  return <ContentPageView slug="return-policy" />;
}
