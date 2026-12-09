import React from 'react'
import { Select as Primitive } from '@base-ui/react/select'
import { Icon } from '../icon'

type OptionProps = {
  value?: string
  children: React.ReactNode
  disabled?: boolean
  title?: string
}

export function SelectOption({ value, children, ...props }: OptionProps) {
  return (
    <Primitive.Item
      className="select-option"
      value={value ?? String(children)}
      {...props}
    >
      <Primitive.ItemText>{children}</Primitive.ItemText>
      <Primitive.ItemIndicator>
        <Icon name="check" size={15} />
      </Primitive.ItemIndicator>
    </Primitive.Item>
  )
}

export function Select({
  children,
  value,
  onValueChange,
  disabled,
  className,
  size = 'default',
  ...props
}: {
  children: React.ReactNode
  value: string
  onValueChange: (value: string) => void
  disabled?: boolean
  className?: string
  size?: 'sm' | 'default'
  'aria-label'?: string
}) {
  const items = React.Children.toArray(children)
    .filter(React.isValidElement<OptionProps>)
    .map(({ props }) => ({
      value: props.value ?? String(props.children),
      label: props.children,
    }))
  return (
    <span className={className} data-slot="select-wrapper">
      <Primitive.Root
        items={items}
        value={value}
        onValueChange={onValueChange}
        disabled={disabled}
        modal={false}
      >
        <Primitive.Trigger
          data-slot="select-trigger"
          data-size={size}
          {...props}
        >
          <Primitive.Value />
          <Icon name="chevron-down" size={14} />
        </Primitive.Trigger>
        <Primitive.Portal>
          <Primitive.Positioner
            className="select-positioner"
            align="start"
            sideOffset={5}
            alignItemWithTrigger={false}
          >
            <Primitive.Popup className="select-popup">
              <Primitive.List>{children}</Primitive.List>
            </Primitive.Popup>
          </Primitive.Positioner>
        </Primitive.Portal>
      </Primitive.Root>
    </span>
  )
}
