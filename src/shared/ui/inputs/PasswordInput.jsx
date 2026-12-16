/**
 * Purpose: Password input with a show/hide toggle. Takes the same props as Input.
 */
import { Eye, EyeOff } from 'lucide-react'
import { forwardRef, useState } from 'react'
import { IconButton } from '../buttons/IconButton.jsx'
import { Input } from './Input.jsx'

export const PasswordInput = forwardRef(function PasswordInput(props, ref) {
  const [visible, setVisible] = useState(false)
  const label = `${visible ? 'Hide' : 'Show'} ${props.label?.toLowerCase() ?? 'password'}`

  return (
    <Input
      ref={ref}
      type={visible ? 'text' : 'password'}
      autoCapitalize="none"
      spellCheck={false}
      {...props}
      addon={<IconButton icon={visible ? EyeOff : Eye} label={label} aria-pressed={visible} size={20} onClick={() => setVisible((value) => !value)} />}
    />
  )
})
