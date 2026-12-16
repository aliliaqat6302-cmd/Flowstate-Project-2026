import GlassSelect, { GlassSelectOption } from "@/components/ui-kit/GlassSelect";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Printer } from "lucide-react";
import Panel from "@/components/ui-kit/Panel";
import PrintPreviewDialog from "@/components/pos/PrintPreviewDialog";

export default function PrintCenter({ title, subtitle, records, toOrder, branch, settings, type, placeholder, getLabel, className = "" }) {
  const [selectedId, setSelectedId] = useState("");
  const [previewOrder, setPreviewOrder] = useState(null);

  const selected = records.find((r) => r.id === selectedId);

  const handlePrint = () => {
    if (!selected) return;
    setPreviewOrder(toOrder(selected));
  };

  return (
    <Panel title={title} subtitle={subtitle} className={className}>
      {records.length === 0 ? (
        <p className="text-sm text-muted-foreground">No transactions available to print.</p>
      ) : (
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
          <div className="flex-1">
            <Label htmlFor="print-transaction" className="text-xs text-muted-foreground">Select transaction</Label>
            <GlassSelect id="print-transaction"
              className="h-10 mt-1"
              value={selectedId}
              onValueChange={setSelectedId}
            >
              <GlassSelectOption value="">{placeholder || "Select a transaction..."}</GlassSelectOption>
              {records.map((r) => (
                <GlassSelectOption key={r.id} value={r.id}>
                  {getLabel ? getLabel(r) : `${r.date} — ${r.productName || r.description || ""}`}
                </GlassSelectOption>
              ))}
            </GlassSelect>
          </div>
          <Button onClick={handlePrint} disabled={!selected} className="sm:w-auto">
            <Printer className="h-4 w-4" /> Print Receipt
          </Button>
        </div>
      )}

      <PrintPreviewDialog
        open={!!previewOrder}
        onClose={() => setPreviewOrder(null)}
        order={previewOrder}
        branch={branch}
        settings={settings}
        type={type}
      />
    </Panel>
  );
}