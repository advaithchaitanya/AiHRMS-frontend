/**
 * Purpose: Edit organization drawer. Only the name can be changed: the company code is used to sign in and the
 * status belongs to the platform. If the organization changed meanwhile nothing is saved and the typed name
 * stays until the administrator chooses to reload.
 */
import { useState } from 'react'
import { Input } from '../../../shared/ui/inputs/Input.jsx'
import { Drawer } from '../../../shared/ui/overlays/Drawer.jsx'
import { SaveError } from '../components/SaveError.jsx'
import { ORGANIZATION_NAME_MAX, updateOrganization } from './organization.api.js'

/** @param {{ organization: object, onClose: () => void, onReload: () => void, onSaved: () => void }} props */
export function EditOrganizationDrawer({ organization, onClose, onReload, onSaved }) {
  // As it was when the drawer opened, so a reload behind it can't change what the edit started from.
  const [start] = useState(organization)
  const [name, setName] = useState(start.name)
  const [nameError, setNameError] = useState()
  const [formError, setFormError] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    if (submitting) return
    const next = name.trim()
    setNameError(next ? undefined : 'Enter the organization name.')
    setFormError(null)
    if (!next) return
    if (next === start.name) {
      onClose() // nothing to save
      return
    }
    setSubmitting(true)
    try {
      await updateOrganization({ revision: start.revision, name: next })
      onSaved()
    } catch (error) {
      setNameError(error?.fieldErrors?.name)
      setFormError(error)
      setSubmitting(false)
    }
  }

  return (
    <Drawer
      title="Edit organization"
      description="The new name is shown to every administrator of your company."
      onClose={onClose}
      onSubmit={handleSubmit}
      submitting={submitting}
      dirty={name !== start.name}
      error={formError && <SaveError error={formError} what="the details" onReload={onReload} />}
    >
      <Input
        label="Organization name"
        required
        value={name}
        maxLength={ORGANIZATION_NAME_MAX}
        error={nameError}
        onChange={(event) => {
          setName(event.target.value)
          setNameError(undefined)
        }}
        data-autofocus
      />
    </Drawer>
  )
}
