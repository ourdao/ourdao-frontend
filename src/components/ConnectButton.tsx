'use client'

/**
 * Wallet connect button backed by the wallet context. Exposes both
 * a plain <ConnectButton /> and a <ConnectButton.Custom> render-prop variant
 * for pages that need custom layout around the connect/account state.
 */
import { useEffect, useState, type ReactNode } from 'react'
import { Check, Copy } from 'lucide-react'
import toast from 'react-hot-toast'
import { announce } from '@/lib/announce'
import { useWallet } from '@/lib/wallet'
import { mapWalletKitError } from '@/lib/wallet-errors'
import { formatStellarAddress } from '@/lib/stellar'
import { Button } from '@/components/ui/button'

interface CustomRenderProps {
  account?: { address: string; displayName: string }
  chain: { unsupported: boolean }
  openConnectModal: () => void
  openAccountModal: () => void
  mounted: boolean
  authenticationStatus: 'authenticated' | 'unauthenticated'
}

function CopyWalletAddress({ address }: { address: string }) {
  const [copyCount, setCopyCount] = useState(0)
  const copied = copyCount > 0

  useEffect(() => {
    if (!copyCount) return
    const timeout = setTimeout(() => setCopyCount(0), 1500)
    return () => clearTimeout(timeout)
  }, [copyCount])

  const copyAddress = async () => {
    try {
      await navigator.clipboard.writeText(address)
      setCopyCount((count) => count + 1)
      announce('Wallet address copied')
    } catch {
      toast.error('Could not copy wallet address')
    }
  }

  const Icon = copied ? Check : Copy
  return (
    <Button
      type="button"
      variant="outline"
      size="icon"
      onClick={copyAddress}
      className="shrink-0"
      aria-label="Copy wallet address"
      title={copied ? 'Address copied' : 'Copy wallet address'}
    >
      <Icon aria-hidden="true" />
    </Button>
  )
}

function ConnectButton() {
  const { address, isConnected, connect, connectWithKit, disconnect, connecting, isRestoring } =
    useWallet()

  const handleConnect = async () => {
    try {
      await connect()
    } catch (err) {
      toast.error(mapWalletKitError(err))
    }
  }

  const handleConnectWithKit = async () => {
    if (!connectWithKit) return
    try {
      await connectWithKit()
    } catch (err) {
      toast.error(mapWalletKitError(err))
    }
  }

  if (isRestoring) {
    return <Button disabled>Restoring wallet…</Button>
  }

  if (isConnected && address) {
    return (
      <div className="flex items-center gap-1">
        <Button
          type="button"
          variant="outline"
          className="px-2 sm:px-4"
          onClick={disconnect}
          title={address}
        >
          {formatStellarAddress(address)}
        </Button>
        <CopyWalletAddress key={address} address={address} />
      </div>
    )
  }
  return (
    <div className="flex items-center gap-1">
      <Button onClick={handleConnect} disabled={connecting}>
        {connecting ? 'Connecting…' : 'Connect Wallet'}
      </Button>
      {typeof connectWithKit === 'function' && (
        <Button variant="ghost" size="sm" onClick={handleConnectWithKit} disabled={connecting}>
          More wallets
        </Button>
      )}
    </div>
  )
}

function Custom({ children }: { children: (props: CustomRenderProps) => ReactNode }) {
  const { address, isConnected, connect, disconnect, networkMismatch } = useWallet()
  return (
    <>
      {children({
        account:
          isConnected && address
            ? { address, displayName: formatStellarAddress(address) }
            : undefined,
        chain: { unsupported: networkMismatch },
        openConnectModal: connect,
        openAccountModal: disconnect,
        mounted: true,
        authenticationStatus: isConnected ? 'authenticated' : 'unauthenticated',
      })}
    </>
  )
}

ConnectButton.Custom = Custom

export { ConnectButton }
