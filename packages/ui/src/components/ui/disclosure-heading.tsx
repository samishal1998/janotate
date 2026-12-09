import React from 'react'
import { Icon } from '../icon'

export function DisclosureHeading({
  icon,
  children,
  detail,
  ...props
}: React.ComponentProps<'summary'> & {
  icon: React.ComponentProps<typeof Icon>['name']
  detail?: string
}) {
  return (
    <summary {...props} className="disclosure-heading">
      <span className="disclosure-icon">
        <Icon name={icon} size={17} />
      </span>
      <span className="disclosure-copy">
        <span className="disclosure-title">{children}</span>
        {detail && <span className="disclosure-detail">{detail}</span>}
      </span>
      <Icon className="disclosure-chevron" name="chevron-right" size={15} />
    </summary>
  )
}
