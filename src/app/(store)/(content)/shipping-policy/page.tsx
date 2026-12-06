import type { Metadata } from "next";
import {
  ContentPageView,
  getContentMetadata,
} from "@/components/store/content-page-view";

export async function generateMetadata(): Promise<Metadata> {
  return getContentMetadata("shipping-policy");
}

export default function ShippingPolicyPage() {
  return <ContentPageView slug="shipping-policy" />;
}
