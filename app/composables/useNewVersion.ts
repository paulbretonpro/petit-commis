/**
 * A version newer than the open app is online (see the new-version plugin).
 * `visible` goes back to false when the user closes the message.
 */
export default function () {
  const available = useState('new-version-available', () => false)
  const visible = useState('new-version-visible', () => false)

  return { available, visible }
}
