import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { cn } from "../cn";
import {
  overlayClasses,
  panelBodyClasses,
  panelClasses,
  panelCloseClasses,
  panelDescriptionClasses,
  panelFooterClasses,
  panelHeaderClasses,
  panelSizes,
  panelTitleClasses,
  type PanelSize,
} from "./overlay";

export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogClose = DialogPrimitive.Close;

export interface DialogContentProps extends React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content> {
  size?: PanelSize;
}

/**
 * The panel. Always give it a `<DialogTitle>`; Radix warns without one and
 * screen readers announce nothing. Portalled to `<body>`, so the overlay
 * carries `pf-root` with it.
 */
export const DialogContent = React.forwardRef<React.ElementRef<typeof DialogPrimitive.Content>, DialogContentProps>(
  ({ className, children, size = "md", ...props }, ref) => (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className={cn("pf-root", overlayClasses)}>
        <DialogPrimitive.Content ref={ref} className={cn(panelClasses, panelSizes[size], className)} {...props}>
          {children}
          <DialogPrimitive.Close className={panelCloseClasses}>
            <X className="pf-size-4" aria-hidden="true" />
            <span className="pf-sr-only">Close</span>
          </DialogPrimitive.Close>
        </DialogPrimitive.Content>
      </DialogPrimitive.Overlay>
    </DialogPrimitive.Portal>
  ),
);
DialogContent.displayName = "DialogContent";

export const DialogHeader = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn(panelHeaderClasses, className)} {...props} />
);
DialogHeader.displayName = "DialogHeader";

export const DialogBody = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn(panelBodyClasses, className)} {...props} />
);
DialogBody.displayName = "DialogBody";

export const DialogFooter = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn(panelFooterClasses, className)} {...props} />
);
DialogFooter.displayName = "DialogFooter";

export const DialogTitle = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>
>(({ className, ...props }, ref) => <DialogPrimitive.Title ref={ref} className={cn(panelTitleClasses, className)} {...props} />);
DialogTitle.displayName = "DialogTitle";

export const DialogDescription = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Description ref={ref} className={cn(panelDescriptionClasses, className)} {...props} />
));
DialogDescription.displayName = "DialogDescription";
