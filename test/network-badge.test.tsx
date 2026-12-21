// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import { renderWithProviders } from './test-utils'
import { ConnectButton } from '@/components/ConnectButton'
import { NetworkBadge } from '@/components/NetworkBadge'

const mockUseWallet = vi.fn()

vi.mock('@/lib/wallet', () => ({
  useWallet: () => mockUseWallet(),
}))

describe('NetworkBadge', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it.each(['light', 'dark'])('keeps wallet controls in sync during restore in %s mode', (theme) => {
    const controls = () => (
      <div className={theme}>
        <ConnectButton />
        <NetworkBadge />
      </div>
    )
    const wallet = { walletNetwork: 'TESTNET', appNetwork: 'Testnet' }

    mockUseWallet.mockReturnValue({ ...wallet, isRestoring: true, isConnected: false })
    const { rerender } = renderWithProviders(controls())
    expect(screen.getByRole('button', { name: 'Restoring wallet…' })).toBeDisabled()
    expect(screen.queryByRole('button', { name: 'Connect Wallet' })).not.toBeInTheDocument()
    expect(screen.queryByText('Testnet')).not.toBeInTheDocument()

    // The provider can have the address and network before the restore settles.
    const address = 'GALICE1234567890'
    mockUseWallet.mockReturnValue({ ...wallet, isRestoring: true, isConnected: true, address })
    rerender(controls())
    expect(screen.getByRole('button', { name: 'Restoring wallet…' })).toBeDisabled()
    expect(screen.queryByText('Testnet')).not.toBeInTheDocument()

    mockUseWallet.mockReturnValue({ ...wallet, isRestoring: false, isConnected: true, address })
    rerender(controls())
    expect(screen.getByTitle(address)).toBeEnabled()
    expect(screen.getByText('Testnet')).toBeInTheDocument()

    mockUseWallet.mockReturnValue({ ...wallet, isRestoring: false, isConnected: false })
    rerender(controls())
    expect(screen.getByRole('button', { name: 'Connect Wallet' })).toBeEnabled()
    expect(screen.queryByText('Testnet')).not.toBeInTheDocument()
  })

  it('does not render when wallet is not connected', () => {
    mockUseWallet.mockReturnValue({
      walletNetwork: null,
      isConnected: false,
      appNetwork: 'Testnet',
    })

    // ThemeProvider injects its own <script>, so assert on the badge span
    // rather than on the container being empty.
    const { container } = renderWithProviders(<NetworkBadge />)
    expect(container.querySelector('span')).toBeNull()
  })

  it('does not render when wallet is connected but network is unknown', () => {
    mockUseWallet.mockReturnValue({
      walletNetwork: null,
      isConnected: true,
      appNetwork: 'Testnet',
    })

    const { container } = renderWithProviders(<NetworkBadge />)
    expect(container.querySelector('span')).toBeNull()
  })

  it('renders Mainnet label for PUBLIC network', () => {
    mockUseWallet.mockReturnValue({
      walletNetwork: 'PUBLIC',
      isConnected: true,
      appNetwork: 'Testnet',
    })

    renderWithProviders(<NetworkBadge />)
    expect(screen.getByText('Mainnet')).toBeInTheDocument()
  })

  it('renders Testnet label with visual prominence for TESTNET network', () => {
    mockUseWallet.mockReturnValue({
      walletNetwork: 'TESTNET',
      isConnected: true,
      appNetwork: 'Testnet',
    })

    renderWithProviders(<NetworkBadge />)
    const badge = screen.getByText('Testnet')
    expect(badge).toBeInTheDocument()
    // Testnet has yellow styling for visual distinction
    expect(badge).toHaveClass('bg-yellow-100')
  })

  it('renders Futurenet label with visual prominence for FUTURENET network', () => {
    mockUseWallet.mockReturnValue({
      walletNetwork: 'FUTURENET',
      isConnected: true,
      appNetwork: 'Testnet',
    })

    renderWithProviders(<NetworkBadge />)
    const badge = screen.getByText('Futurenet')
    expect(badge).toBeInTheDocument()
    // Futurenet has purple styling for visual distinction
    expect(badge).toHaveClass('bg-purple-100')
  })

  it('renders the app label as-is when neither network has a predefined style', () => {
    mockUseWallet.mockReturnValue({
      walletNetwork: 'Custom Network',
      isConnected: true,
      appNetwork: 'Custom Network',
    })

    renderWithProviders(<NetworkBadge />)
    expect(screen.getByText('Custom Network')).toBeInTheDocument()
  })
})
