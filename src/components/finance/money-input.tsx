"use client";

import type { InputHTMLAttributes } from "react";
import { Input } from "@/components/ui/field";
import { moneyInputValue, parseMoney } from "@/lib/validation/finance";

/** Campo de valor em reais: aceita "1234,5" e formata para "1.234,50" ao sair do campo. */
export function MoneyInput(props: Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "inputMode">) {
  return (
    <div className="relative">
      <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm text-ink-3">R$</span>
      <Input
        {...props}
        inputMode="decimal"
        autoComplete="off"
        placeholder="0,00"
        className="tabular pl-10"
        onBlur={(e) => {
          const n = parseMoney(e.currentTarget.value);
          if (!Number.isNaN(n)) e.currentTarget.value = moneyInputValue(n);
          props.onBlur?.(e);
        }}
      />
    </div>
  );
}
