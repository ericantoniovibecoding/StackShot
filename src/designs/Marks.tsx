export function XMark({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} aria-hidden viewBox="0 0 24 24" fill="currentColor">
      <path d="M18.9 2H22l-7.5 8.6L23.3 22h-6.9l-5.37-7.02L4.9 22H1.76l7.8-8.94L1.09 2h7.08l4.85 6.4L18.9 2Zm-1.11 18h1.87L7.14 3.9h-2Z" />
    </svg>
  )
}
export function SubMark({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} aria-hidden viewBox="0 0 24 24" fill="currentColor">
      <path d="M2 2h20v2.5H2zm0 4.5h20V9H2zm0 4.5h20v12l-10-5.6L2 23z" />
    </svg>
  )
}
