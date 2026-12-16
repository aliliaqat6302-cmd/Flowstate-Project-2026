import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import ReceiptTemplate from "./ReceiptTemplate";
import PrintDropdown from "./PrintDropdown";

export default function ReceiptView({ order, branch, settings, onClose, onPrintSelect }) {
  if (!order) return null;
  return (
    <Dialog open={!!order} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <DialogTitle className="sr-only">Receipt</DialogTitle>
        <DialogDescription className="sr-only">Review the completed sale and its payment details.</DialogDescription>
        <div className="mb-4 flex justify-end gap-2 no-print">
          <PrintDropdown onSelect={onPrintSelect} />
          <Button variant="outline" onClick={onClose}>Close</Button>
        </div>
        <div className="overflow-x-auto">
          <ReceiptTemplate order={order} branch={branch} settings={settings} paperSize={settings?.paperSize || "80mm"} type="receipt" />
        </div>
      </DialogContent>
    </Dialog>
  );
}