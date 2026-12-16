import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

/** @param {{ title: string, description: string, open: boolean, onOpenChange: (open: boolean) => void, variant?: import('react').ComponentProps<typeof Button>['variant'], children: import('react').ReactNode }} props */
export default function ActionSheet({ title, description, open, onOpenChange, variant = "default", children }) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetTrigger asChild>
        <Button variant={variant}><Plus aria-hidden="true" />{title}</Button>
      </SheetTrigger>
      <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
        <SheetHeader className="mb-5">
          <SheetTitle className="flow-display-title">{title}</SheetTitle>
          <SheetDescription>{description}</SheetDescription>
        </SheetHeader>
        {children}
      </SheetContent>
    </Sheet>
  );
}
