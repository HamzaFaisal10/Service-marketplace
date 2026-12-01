"use client";

import { startTransition } from "react";

/**
 * A <form> that submits through a server action without React resetting the fields
 * afterwards, so people don't have to retype everything when validation fails.
 */
export function ActionForm({ action, children, ...rest }: Omit<React.FormHTMLAttributes<HTMLFormElement>, "action"> & { action: (fd: FormData) => void }) {
  return (
    <form
      {...rest}
      onSubmit={(e) => {
        rest.onSubmit?.(e);
        if (e.defaultPrevented) return;
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(() => action(fd));
      }}
    >
      {children}
    </form>
  );
}
