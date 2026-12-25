import { Field } from "@/components/site/form"
import { INPUT } from "@/components/site/input-class"
import type { AdminField } from "@/lib/admin/resources"

/** Form controls for one record, built from the field list in lib/admin/resources.ts. */
export function RecordFields({ fields, record }: { fields: AdminField[]; record: Record<string, unknown> | null }) {
  return (
    <>
      {fields.map((f) => {
        const value = record ? record[f.name] : f.defaultValue
        if (f.type === "checkbox") {
          return (
            <label key={f.name} className="flex min-h-11 items-start gap-3 text-base font-bold text-ftc-ink">
              <input type="checkbox" name={f.name} defaultChecked={Boolean(value)} className="mt-0.5 h-6 w-6 shrink-0 accent-ftc-accent" />
              <span>
                {f.label}
                {f.hint && <span className="mt-1 block text-sm font-normal text-ftc-muted">{f.hint}</span>}
              </span>
            </label>
          )
        }
        const common = { name: f.name, required: f.required, className: INPUT, defaultValue: value == null ? "" : String(value) }
        return (
          <Field key={f.name} label={f.label} hint={f.hint} optional={!f.required}>
            {f.type === "textarea" ? (
              <textarea {...common} rows={5} maxLength={f.max} />
            ) : f.type === "select" ? (
              <select {...common}>
                <option value="" disabled={f.required}>
                  Chọn…
                </option>
                {f.options?.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            ) : (
              <input {...common} type={f.type === "number" || f.type === "date" ? f.type : "text"} maxLength={f.max} />
            )}
          </Field>
        )
      })}
    </>
  )
}
