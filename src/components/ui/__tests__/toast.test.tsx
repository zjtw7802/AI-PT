import { render, screen, act } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ToastProvider, useToast } from '../toast'

function ToastTrigger({ type = 'success' as const, title = 'Test toast', description = '' }) {
  const { toast } = useToast()
  return (
    <button onClick={() => toast({ type, title, description: description || undefined })}>
      Show Toast
    </button>
  )
}

describe('Toast', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('renders children without toasts initially', () => {
    render(
      <ToastProvider>
        <p>Hello</p>
      </ToastProvider>
    )
    expect(screen.getByText('Hello')).toBeInTheDocument()
    expect(screen.queryByText('Test toast')).not.toBeInTheDocument()
  })

  it('shows a toast when triggered', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    render(
      <ToastProvider>
        <ToastTrigger />
      </ToastProvider>
    )
    await user.click(screen.getByText('Show Toast'))
    expect(screen.getByText('Test toast')).toBeInTheDocument()
  })

  it('shows toast with description', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    render(
      <ToastProvider>
        <ToastTrigger title="Title" description="Details here" />
      </ToastProvider>
    )
    await user.click(screen.getByText('Show Toast'))
    expect(screen.getByText('Title')).toBeInTheDocument()
    expect(screen.getByText('Details here')).toBeInTheDocument()
  })

  it('auto-dismisses after 4 seconds', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    render(
      <ToastProvider>
        <ToastTrigger />
      </ToastProvider>
    )
    await user.click(screen.getByText('Show Toast'))
    expect(screen.getByText('Test toast')).toBeInTheDocument()

    act(() => { vi.advanceTimersByTime(4100) })
    expect(screen.queryByText('Test toast')).not.toBeInTheDocument()
  })

  it('can show multiple toasts', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    render(
      <ToastProvider>
        <ToastTrigger />
      </ToastProvider>
    )
    await user.click(screen.getByText('Show Toast'))
    await user.click(screen.getByText('Show Toast'))
    const toasts = screen.getAllByText('Test toast')
    expect(toasts.length).toBe(2)
  })

  it('renders different toast types', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    const { rerender } = render(
      <ToastProvider>
        <ToastTrigger type="error" title="Error!" />
      </ToastProvider>
    )
    await user.click(screen.getByText('Show Toast'))
    expect(screen.getByText('Error!')).toBeInTheDocument()
  })
})
