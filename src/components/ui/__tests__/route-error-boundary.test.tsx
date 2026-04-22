import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { RouteErrorBoundary } from '../route-error-boundary'

function ThrowError({ shouldThrow }: { shouldThrow: boolean }) {
  if (shouldThrow) throw new Error('Route kaboom')
  return <p>Route content</p>
}

describe('RouteErrorBoundary', () => {
  const originalError = console.error
  beforeAll(() => { console.error = vi.fn() })
  afterAll(() => { console.error = originalError })

  it('renders children when no error', () => {
    render(
      <RouteErrorBoundary>
        <ThrowError shouldThrow={false} />
      </RouteErrorBoundary>
    )
    expect(screen.getByText('Route content')).toBeInTheDocument()
  })

  it('renders route-level fallback when child throws', () => {
    render(
      <RouteErrorBoundary>
        <ThrowError shouldThrow={true} />
      </RouteErrorBoundary>
    )
    expect(screen.queryByText('Route content')).not.toBeInTheDocument()
    expect(screen.getByText('\u9875\u9762\u52a0\u8f7d\u51fa\u9519')).toBeInTheDocument()
    expect(screen.getByText(/\u5176\u4ed6\u9875\u9762\u4e0d\u53d7\u5f71\u54cd/)).toBeInTheDocument()
  })

  it('shows retry button and error details', () => {
    render(
      <RouteErrorBoundary>
        <ThrowError shouldThrow={true} />
      </RouteErrorBoundary>
    )
    expect(screen.getByText('\u91cd\u8bd5')).toBeInTheDocument()
    expect(screen.getByText('\u9519\u8bef\u8be6\u60c5')).toBeInTheDocument()
    expect(screen.getByText('Route kaboom')).toBeInTheDocument()
  })

  it('shows back and home navigation buttons', () => {
    render(
      <RouteErrorBoundary>
        <ThrowError shouldThrow={true} />
      </RouteErrorBoundary>
    )
    expect(screen.getByText('\u8fd4\u56de')).toBeInTheDocument()
    expect(screen.getByText('\u9996\u9875')).toBeInTheDocument()
  })

  it('resets error state when retry is clicked', async () => {
    const user = userEvent.setup()
    // Wrap in a stateful component so we can control the throw
    let shouldThrow = true
    function Wrapper() {
      if (shouldThrow) throw new Error('Route kaboom')
      return <p>Recovered!</p>
    }

    const { rerender } = render(
      <RouteErrorBoundary routeKey="1">
        <Wrapper />
      </RouteErrorBoundary>
    )
    expect(screen.getByText('\u9875\u9762\u52a0\u8f7d\u51fa\u9519')).toBeInTheDocument()

    // Stop throwing and click retry
    shouldThrow = false
    await user.click(screen.getByText('\u91cd\u8bd5'))
    expect(screen.getByText('Recovered!')).toBeInTheDocument()
  })

  it('auto-resets when routeKey changes', () => {
    let shouldThrow = true
    function Wrapper() {
      if (shouldThrow) throw new Error('Route kaboom')
      return <p>New route content</p>
    }

    const { rerender } = render(
      <RouteErrorBoundary routeKey="route-1">
        <Wrapper />
      </RouteErrorBoundary>
    )
    expect(screen.getByText('\u9875\u9762\u52a0\u8f7d\u51fa\u9519')).toBeInTheDocument()

    // Change route key and stop throwing
    shouldThrow = false
    rerender(
      <RouteErrorBoundary routeKey="route-2">
        <Wrapper />
      </RouteErrorBoundary>
    )
    expect(screen.getByText('New route content')).toBeInTheDocument()
  })

  it('home link points to /', () => {
    render(
      <RouteErrorBoundary>
        <ThrowError shouldThrow={true} />
      </RouteErrorBoundary>
    )
    const homeLink = screen.getByText('\u9996\u9875').closest('a')
    expect(homeLink).toHaveAttribute('href', '/')
  })
})
