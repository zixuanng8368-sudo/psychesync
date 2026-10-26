"use client";

import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";

type FormFieldProps = {
  name: string;
  value: string;
  onChange: (...event: unknown[]) => void;
  onBlur: () => void;
  ref?: React.Ref<HTMLInputElement>;
};

export default function PasswordInput({
  field,
  disabled,
  id,
  ...props
}: Readonly<{
  field: FormFieldProps;
  disabled: boolean;
} & React.ComponentProps<"input">>) {
  const [show, setShow] = useState(false);

  return (
    <div className="relative">
      <input
        {...field}
        {...props}
        id={id}
        type={show ? "text" : "password"}
        disabled={disabled}
        className="
            w-full
            rounded-md
            border
            border-input
            bg-background
            px-3
            py-2
            text-sm
            outline-none
            focus:ring-2
            focus:ring-primary
        "
      />

      <button
        type="button"
        onClick={() => setShow(!show)}
        className="
            absolute
            right-3
            top-1/2
            -translate-y-1/2
        "
      >
        {show ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  );
}
