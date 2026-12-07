"use client";

import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";

export function InvoicePrintButton() {
  return (
    <Button
      type="button"
      variant="primary"
      onClick={() => window.print()}
    >
      <Printer className="size-4" aria-hidden="true" />
      <span>Print / Save as PDF</span>
    </Button>
  );
}
