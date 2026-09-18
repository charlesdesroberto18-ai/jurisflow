import {
  forwardRef,
  useId,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { cn } from "@/lib/cn";

const controlBase =
  "w-full rounded-control border bg-surface px-3 text-[15px] text-ink placeholder:text-ink-3 transition-colors focus:outline-none focus:ring-2 focus:ring-brand/25 disabled:bg-subtle disabled:text-ink-3";

function controlClasses(invalid: boolean, className?: string) {
  return cn(controlBase, invalid ? "border-danger focus:border-danger" : "border-line-strong focus:border-brand", className);
}

type ControlProps = { id: string; "aria-invalid"?: boolean; "aria-describedby"?: string };

type FieldProps = {
  label: string;
  error?: string;
  hint?: string;
  required?: boolean;
  className?: string;
  children: (props: ControlProps) => ReactNode;
};

/** Envolve um controle com rótulo, dica e mensagem de erro acessíveis. */
export function Field({ label, error, hint, required, className, children }: FieldProps) {
  const id = useId();
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={id} className="text-sm font-medium text-ink">
        {label}
        {required && <span className="text-danger"> *</span>}
      </label>
      {children({ id, "aria-invalid": error ? true : undefined, "aria-describedby": describedBy })}
      {error ? (
        <p id={`${id}-error`} className="text-sm text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-sm text-ink-3">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function Input(
  { className, ...props },
  ref,
) {
  return <input ref={ref} className={controlClasses(!!props["aria-invalid"], cn("h-10", className))} {...props} />;
});

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(function Textarea(
  { className, rows = 4, ...props },
  ref,
) {
  return (
    <textarea ref={ref} rows={rows} className={controlClasses(!!props["aria-invalid"], cn("py-2", className))} {...props} />
  );
});

const chevron =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23737c76' stroke-width='2'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")";

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(function Select(
  { className, children, style, ...props },
  ref,
) {
  return (
    <select
      ref={ref}
      className={controlClasses(
        !!props["aria-invalid"],
        cn("h-10 appearance-none bg-[length:16px] bg-[right_10px_center] bg-no-repeat pr-9", className),
      )}
      style={{ backgroundImage: chevron, ...style }}
      {...props}
    >
      {children}
    </select>
  );
});

/** Seletor de data nativo: acessível, navegável pelo teclado e com calendário do sistema no celular. */
export const DateInput = forwardRef<HTMLInputElement, Omit<InputHTMLAttributes<HTMLInputElement>, "type">>(
  function DateInput(props, ref) {
    return <Input ref={ref} type="date" {...props} />;
  },
);
