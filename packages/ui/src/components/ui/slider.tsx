import React from 'react'
import { Slider as Primitive } from '@base-ui/react/slider'

export function Slider({
  label,
  valueText,
  ...props
}: {
  label: string
  valueText: string
  min: number
  max: number
  step: number
  value: number
  disabled: boolean
  onValueChange: (value: number) => void
}) {
  return (
    <Primitive.Root {...props} className="slider-root">
      <Primitive.Control className="slider-control">
        <Primitive.Track className="slider-track">
          <Primitive.Indicator className="slider-fill" />
        </Primitive.Track>
        <Primitive.Thumb
          className="slider-thumb"
          getAriaLabel={() => label}
          aria-valuetext={valueText}
        />
      </Primitive.Control>
    </Primitive.Root>
  )
}
