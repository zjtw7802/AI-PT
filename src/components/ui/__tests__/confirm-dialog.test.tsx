import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ConfirmDialog } from '../confirm-dialog'

const defaults = {
  open: true,
  onClose: vi.fn(),
  onConfirm: vi.fn(),
  title: 'Delete item?',
  description: 'This action cannot be undone.',
}

describe('ConfirmDialog', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders nothing when open is false', () => {
    render(<ConfirmDialog {...defaults} open={false} />)
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })

  it('renders dialog when open is true', () => {
    render(<ConfirmDialog {...defaults} />)
    expect(screen.getByRole('alertdialog')).toBeInTheDocument()
    expect(screen.getByText('Delete item?')).toBeInTheDocument()
    expect(screen.getByText('This action cannot be undone.')).toBeInTheDocument()
  })

  it('renders default confirm and cancel labels', () => {
    render(<ConfirmDialog {...defaults} />)
    expect(screen.getByText('\u786e\u8ba4')).toBeInTheDocument()
    expect(screen.getByText('\u53d6\u6d88')).toBeInTheDocument()
  })

  it('renders custom confirm and cancel labels', () => {
    render(<ConfirmDialog {...defaults} confirmLabel="Yes, delete" cancelLabel="No, keep" />)
    expect(screen.getByText('Yes, delete')).toBeInTheDocument()
    expect(screen.getByText('No, keep')).toBeInTheDocument()
  })

  it('calls onClose when cancel is clicked', async () => {
    const user = userEvent.setup()
    render(<ConfirmDialog {...defaults} />)
    await user.click(screen.getByText('\u53d6\u6d88'))
    expect(defaults.onClose).toHaveBeenCalledTimes(1)
  })

  it('calls onConfirm and onClose when confirm is clicked', async () => {
    const user = userEvent.setup()
    render(<ConfirmDialog {...defaults} />)
    await user.click(screen.getByText('\u786e\u8ba4'))
    expect(defaults.onConfirm).toHaveBeenCalledTimes(1)
    expect(defaults.onClose).toHaveBeenCalledTimes(1)
  })

  it('calls onClose when backdrop is clicked', async () => {
    const user = userEvent.setup()
    render(<ConfirmDialog {...defaults} />)
    // Backdrop is the aria-hidden div
    const backdrop = screen.getByRole('alertdialog').parentElement!.querySelector('[aria-hidden="true"]')!
    await user.click(backdrop)
    expect(defaults.onClose).toHaveBeenCalledTimes(1)
  })

  it('calls onClose when Escape key is pressed', async () => {
    const user = userEvent.setup()
    render(<ConfirmDialog {...defaults} />)
    // Dialog focuses itself via requestAnimationFrame; simulate that
    screen.getByRole('alertdialog').focus()
    await user.keyboard('{Escape}')
    expect(defaults.onClose).toHaveBeenCalled()
  })

  it('has proper ARIA attributes', () => {
    render(<ConfirmDialog {...defaults} />)
    const dialog = screen.getByRole('alertdialog')
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    expect(dialog).toHaveAttribute('aria-labelledby', 'confirm-dialog-title')
    expect(dialog).toHaveAttribute('aria-describedby', 'confirm-dialog-desc')
  })

  it('renders close button with aria-label', () => {
    render(<ConfirmDialog {...defaults} />)
    expect(screen.getByLabelText('\u5173\u95ed\u5bf9\u8bdd\u6846')).toBeInTheDocument()
  })

  it('calls onClose when X button is clicked', async () => {
    const user = userEvent.setup()
    render(<ConfirmDialog {...defaults} />)
    await user.click(screen.getByLabelText('\u5173\u95ed\u5bf9\u8bdd\u6846'))
    expect(defaults.onClose).toHaveBeenCalledTimes(1)
  })
})
