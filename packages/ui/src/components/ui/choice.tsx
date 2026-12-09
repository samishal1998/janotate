import React from 'react'
import { Checkbox as Check } from '@base-ui/react/checkbox'
import { Radio } from '@base-ui/react/radio'
export { RadioGroup } from '@base-ui/react/radio-group'
import { Icon } from '../icon'

export function Checkbox(props: Check.Root.Props) {
  return (
    <Check.Root className="choice-control check-control" {...props}>
      <Check.Indicator>
        <Icon name="check" size={13} />
      </Check.Indicator>
    </Check.Root>
  )
}
export function RadioChoice(props: Radio.Root.Props) {
  return (
    <Radio.Root className="choice-control radio-control" {...props}>
      <Radio.Indicator className="radio-dot" />
    </Radio.Root>
  )
}
