import type { ComponentProps } from 'react'
import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '../../lib/utils'
const buttonVariants = cva(
  'btn inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors disabled:pointer-events-none disabled:opacity-40 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default: 'primary',
        outline: 'outline-button',
        ghost: 'ghost',
        subtle: 'subtle',
        danger: 'danger',
      },
      size: { default: 'h-9 px-3', sm: 'h-8 px-2.5', icon: 'size-9', lg: 'h-10 px-4' },
    },
    defaultVariants: { variant: 'ghost', size: 'default' },
  },
)
export function Button({
  className,
  variant,
  size,
  asChild = false,
  type = 'button',
  ...props
}: ComponentProps<'button'> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : 'button'
  return (
    <Comp
      data-slot="button"
      type={type}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}
export function IconButton({ title, ...props }: ComponentProps<'button'> & { title: string }) {
  return <Button size="icon" title={title} aria-label={title} {...props} />
}
