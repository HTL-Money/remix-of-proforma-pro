import * as React from "react";
import * as AlertDialogPrimitive from "@radix-ui/react-alert-dialog";
import { cn } from "../cn";
import { usePfTheme } from "../theme";
import { Button, type ButtonProps } from "./Button";
import {
  overlayClasses,
  panelBodyClasses,
  panelClasses,
  panelDescriptionClasses,
  panelFooterClasses,
  panelHeaderClasses,
  panelSizes,
  panelTitleClasses,
  type PanelSize,
} from "./overlay";

/**
 * A dialog that interrupts: no outside-click dismissal, focus lands on the
 * cancel action. Use it for the irreversible things (deleting a target,
 * sending to a real inbox), never for ordinary forms.
 */
export const AlertDialog = AlertDialogPrimitive.Root;
export const AlertDialogTrigger = AlertDialogPrimitive.Trigger;

export interface AlertDialogContentProps extends React.ComponentPropsWithoutRef<typeof AlertDialogPrimitive.Content> {
  size?: PanelSize;
}

export const AlertDialogContent = React.forwardRef<
  React.ElementRef<typeof AlertDialogPrimitive.Content>,
  AlertDialogContentProps
>(({ className, size = "sm", ...props }, ref) => {
  const theme = usePfTheme();
  return (
    <AlertDialogPrimitive.Portal>
      <AlertDialogPrimitive.Overlay className={cn("pf-root", overlayClasses)} data-pf-theme={theme}>
        <AlertDialogPrimitive.Content
          ref={ref}
          className={cn(panelClasses, panelSizes[size], className)}
          data-pf-theme={theme}
          {...props}
        />
      </AlertDialogPrimitive.Overlay>
    </AlertDialogPrimitive.Portal>
  );
});
AlertDialogContent.displayName = "AlertDialogContent";

export const AlertDialogHeader = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn(panelHeaderClasses, "pf-pr-6", className)} {...props} />
);
AlertDialogHeader.displayName = "AlertDialogHeader";

export const AlertDialogBody = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn(panelBodyClasses, className)} {...props} />
);
AlertDialogBody.displayName = "AlertDialogBody";

export const AlertDialogFooter = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn(panelFooterClasses, className)} {...props} />
);
AlertDialogFooter.displayName = "AlertDialogFooter";

export const AlertDialogTitle = React.forwardRef<
  React.ElementRef<typeof AlertDialogPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof AlertDialogPrimitive.Title>
>(({ className, ...props }, ref) => (
  <AlertDialogPrimitive.Title ref={ref} className={cn(panelTitleClasses, className)} {...props} />
));
AlertDialogTitle.displayName = "AlertDialogTitle";

export const AlertDialogDescription = React.forwardRef<
  React.ElementRef<typeof AlertDialogPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof AlertDialogPrimitive.Description>
>(({ className, ...props }, ref) => (
  <AlertDialogPrimitive.Description ref={ref} className={cn(panelDescriptionClasses, className)} {...props} />
));
AlertDialogDescription.displayName = "AlertDialogDescription";

/** The confirming button. Defaults to the danger style; pass `variant` to change it. */
export const AlertDialogAction = React.forwardRef<HTMLButtonElement, ButtonProps>(({ variant = "danger", ...props }, ref) => (
  <AlertDialogPrimitive.Action asChild>
    <Button ref={ref} variant={variant} {...props} />
  </AlertDialogPrimitive.Action>
));
AlertDialogAction.displayName = "AlertDialogAction";

export const AlertDialogCancel = React.forwardRef<HTMLButtonElement, ButtonProps>(({ variant = "secondary", ...props }, ref) => (
  <AlertDialogPrimitive.Cancel asChild>
    <Button ref={ref} variant={variant} {...props} />
  </AlertDialogPrimitive.Cancel>
));
AlertDialogCancel.displayName = "AlertDialogCancel";
