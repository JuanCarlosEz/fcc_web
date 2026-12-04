"use client";

import { useCallback, useEffect, useRef, type FormEvent } from "react";

type ActionStatus = { status: string };
type SavedField = { name: string; value: string };

function isSensitiveField(name: string) {
  return /password|contrase(?:n|ñ)a|token|secret/i.test(name);
}

export function usePreserveFormOnError<T extends ActionStatus>(state: T) {
  const formRef = useRef<HTMLFormElement>(null);
  const savedFields = useRef<SavedField[]>([]);

  const preserveBeforeSubmit = useCallback((event: FormEvent<HTMLFormElement>) => {
    const entries = [...new FormData(event.currentTarget).entries()];
    savedFields.current = entries.flatMap(([name, value]) =>
      typeof value === "string" && !name.startsWith("$ACTION_") && !isSensitiveField(name)
        ? [{ name, value }]
        : [],
    );
  }, []);

  useEffect(() => {
    if (state.status === "success") {
      savedFields.current = [];
      return;
    }
    if (state.status !== "error" || !formRef.current || savedFields.current.length === 0) return;

    const values = new Map<string, string[]>();
    for (const field of savedFields.current) values.set(field.name, [...(values.get(field.name) ?? []), field.value]);

    for (const control of Array.from(formRef.current.elements)) {
      if (!(control instanceof HTMLInputElement || control instanceof HTMLSelectElement || control instanceof HTMLTextAreaElement)) continue;
      if (!control.name || isSensitiveField(control.name) || control instanceof HTMLInputElement && ["password", "file", "hidden", "submit", "button", "reset"].includes(control.type)) continue;
      const savedValues = values.get(control.name);
      if (!savedValues) continue;
      if (control instanceof HTMLInputElement && ["checkbox", "radio"].includes(control.type)) {
        control.checked = savedValues.includes(control.value);
      } else if (control instanceof HTMLSelectElement && control.multiple) {
        for (const option of Array.from(control.options)) option.selected = savedValues.includes(option.value);
      } else {
        control.value = savedValues[0];
      }
    }
  }, [state]);

  return { formRef, preserveBeforeSubmit };
}
