"use client";

import { useState } from "react";
import { PackageSearch } from "lucide-react";
import { toast } from "sonner";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { Field } from "@/components/shared/field";
import { QuantityStepper } from "@/components/shared/quantity-stepper";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";

export function StyleguideInteractive() {
  const [qty, setQty] = useState(2);
  const [checked, setChecked] = useState(true);
  const [codEnabled, setCodEnabled] = useState(true);
  const [payment, setPayment] = useState("cod");

  return (
    <div className="space-y-10">
      {/* Interactive form controls */}
      <section className="space-y-4">
        <h2 className="text-h2">Form Controls &amp; Fields</h2>
        <div className="grid gap-6 rounded-[var(--radius-lg)] border border-beige-300 bg-cream-50 p-6 md:grid-cols-2">
          <Field
            id="sg-name"
            label="Full name"
            hint="Used on the shipping label"
            required
          >
            <Input placeholder="Enter your full name" />
          </Field>

          <Field
            id="sg-pincode"
            label="PIN code"
            error="Please enter a valid 6-digit Indian PIN code."
            required
          >
            <Input defaultValue="829" />
          </Field>

          <Field id="sg-category" label="Category">
            <Select defaultValue="food">
              <SelectTrigger id="sg-category">
                <SelectValue placeholder="Choose a category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="food">Food and Groceries</SelectItem>
                <SelectItem value="craft">Handicrafts</SelectItem>
                <SelectItem value="forest">Forest &amp; Natural</SelectItem>
              </SelectContent>
            </Select>
          </Field>

          <Field id="sg-notes" label="Delivery instructions">
            <Textarea placeholder="Landmark or preferred delivery hours" />
          </Field>

          <div className="flex flex-wrap items-center gap-6">
            <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-medium text-ink-900">
              <Checkbox
                checked={checked}
                onCheckedChange={(v) => setChecked(Boolean(v))}
              />
              <span>Save as default address</span>
            </label>

            <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-medium text-ink-900">
              <Switch
                checked={codEnabled}
                onCheckedChange={setCodEnabled}
              />
              <span>Cash on Delivery</span>
            </label>
          </div>

          <RadioGroup value={payment} onValueChange={setPayment}>
            <label className="flex cursor-pointer items-center gap-3 rounded-[var(--radius-sm)] border border-beige-300 bg-cream-100 px-3 py-2.5 text-sm">
              <RadioGroupItem value="cod" />
              <span>Cash on Delivery (COD)</span>
            </label>
            <label className="flex cursor-pointer items-center gap-3 rounded-[var(--radius-sm)] border border-beige-300 bg-cream-100 px-3 py-2.5 text-sm">
              <RadioGroupItem value="razorpay" />
              <span>UPI / Card via Razorpay</span>
            </label>
          </RadioGroup>
        </div>
      </section>

      {/* Quantity stepper, dialogs, sheets, toasts */}
      <section className="space-y-4">
        <h2 className="text-h2">Interactive Feedback &amp; Overlays</h2>
        <div className="flex flex-wrap items-center gap-4 rounded-[var(--radius-lg)] border border-beige-300 bg-cream-50 p-6">
          <QuantityStepper value={qty} onChange={setQty} />

          <Button
            type="button"
            variant="secondary"
            onClick={() => toast.success("Added to your tokri")}
          >
            Trigger success toast
          </Button>

          <Dialog>
            <DialogTrigger asChild>
              <Button type="button" variant="outline">
                Open dialog
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Confirm archive</DialogTitle>
                <DialogDescription>
                  Archiving hides this product from the storefront while keeping
                  past order history intact.
                </DialogDescription>
              </DialogHeader>
              <DialogFooter showCloseButton>
                <Button
                  type="button"
                  variant="destructive"
                  onClick={() => toast.info("Demo confirm clicked")}
                >
                  Archive product
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <Sheet>
            <SheetTrigger asChild>
              <Button type="button" variant="outline">
                Open filter sheet
              </Button>
            </SheetTrigger>
            <SheetContent side="right">
              <SheetHeader>
                <SheetTitle>Filter products</SheetTitle>
                <SheetDescription>
                  Narrow items by category, price, and Ramgarh locality.
                </SheetDescription>
              </SheetHeader>
              <div className="p-4 text-sm text-ink-600">
                Drawer body content renders cleanly with full focus trapping.
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </section>

      {/* Tabs */}
      <section className="space-y-4">
        <h2 className="text-h2">Tabs</h2>
        <Tabs defaultValue="details" className="rounded-[var(--radius-lg)] border border-beige-300 bg-cream-50 p-6">
          <TabsList>
            <TabsTrigger value="details">Product Details</TabsTrigger>
            <TabsTrigger value="specs">Specifications</TabsTrigger>
            <TabsTrigger value="delivery">Delivery &amp; Returns</TabsTrigger>
          </TabsList>
          <TabsContent value="details" className="pt-2 text-ink-600">
            Description and local craft notes appear here.
          </TabsContent>
          <TabsContent value="specs" className="pt-2 text-ink-600">
            Weight, packaging, and shelf-life table.
          </TabsContent>
          <TabsContent value="delivery" className="pt-2 text-ink-600">
            Serviceability depends on configured Ramgarh delivery zones.
          </TabsContent>
        </Tabs>
      </section>

      {/* Empty & Error States */}
      <section className="grid gap-6 md:grid-cols-2">
        <EmptyState
          icon={PackageSearch}
          title="No matching products"
          description="Try clearing a filter or searching for another item from Ramgarh sellers."
          actionLabel="Reset filters"
          onAction={() => toast.info("Filters cleared")}
        />
        <ErrorState
          title="Could not load inventory"
          message="The server took too long to respond. Retry to fetch latest stock."
          onRetry={() => toast.info("Retrying request")}
        />
      </section>
    </div>
  );
}
