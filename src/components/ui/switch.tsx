import * as SwitchPrimitive from '@radix-ui/react-switch'
export function Switch({
  label,
  checked,
  onChange,
}: {
  label: string
  checked: boolean
  onChange: (v: boolean) => void
}) {
  return (
    <label className="switch-row">
      <span>{label}</span>
      <SwitchPrimitive.Root
        className="toggle"
        aria-label={label}
        checked={checked}
        onCheckedChange={onChange}
      >
        <SwitchPrimitive.Thumb className="thumb" />
      </SwitchPrimitive.Root>
    </label>
  )
}
