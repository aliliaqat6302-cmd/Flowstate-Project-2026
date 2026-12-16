import GlassSelect, { GlassSelectOption } from "@/components/ui-kit/GlassSelect";
import { useState, useEffect, useRef } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import ReceiptTemplate from "./ReceiptTemplate";
import { printWithSize } from "@/lib/print";

export default function PrintPreviewDialog({ open, onClose, order, branch, settings, initialPaperSize = undefined, type = "receipt" }) {
  const receipt = useRef(null);
  const [paperSize, setPaperSize] = useState(initialPaperSize || settings?.paperSize || "80mm");
  const [printError, setPrintError] = useState(false);

  useEffect(() => {
    if (open) {
      setPaperSize(initialPaperSize || settings?.paperSize || "80mm");
      setPrintError(false);
    }
  }, [open, initialPaperSize, settings]);

  const handlePrint = () => {
    setPrintError(!printWithSize(paperSize, receipt.current?.querySelector(".receipt-print") ?? null));
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle>Print Preview</DialogTitle>
          <DialogDescription>Review the receipt and select a paper size.</DialogDescription>
        </DialogHeader>
        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto sm:flex-row sm:overflow-hidden">
          <div className="shrink-0 space-y-3 no-print sm:w-48 sm:overflow-y-auto">
            <div>
              <Label htmlFor="preview-paper-size" className="text-xs text-muted-foreground">Paper Size</Label>
              <GlassSelect id="preview-paper-size" className="h-9 mt-1" value={paperSize} onValueChange={setPaperSize}>
                <GlassSelectOption value="58mm">58mm Thermal</GlassSelectOption>
                <GlassSelectOption value="80mm">80mm Thermal</GlassSelectOption>
                <GlassSelectOption value="A4">A4 Sheet</GlassSelectOption>
              </GlassSelect>
            </div>
            <div className="rounded-lg border border-border bg-muted/30 p-3 text-xs text-muted-foreground">
              <div className="font-medium text-foreground mb-1">Printer</div>
              <div>{settings?.printerName || "Default browser printer"}</div>
              <div className="mt-1">Copies can be adjusted in the browser print dialog.</div>
            </div>
          </div>
          <div ref={receipt} className="receipt-preview min-w-0 flex-1 overflow-auto rounded-lg bg-muted/30 p-2 sm:p-4">
            <ReceiptTemplate order={order} branch={branch} settings={settings} paperSize={paperSize} type={type} />
          </div>
        </div>
        {printError && <p role="alert" className="text-sm text-destructive">Could not open printing. Close any other print dialog and try again.</p>}
        <DialogFooter className="no-print">
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={handlePrint} className="rounded-full bg-primary px-6 hover:bg-primary/90">Print</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}