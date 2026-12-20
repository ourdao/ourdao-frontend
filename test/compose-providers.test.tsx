// @vitest-environment jsdom
import { createContext, useContext } from 'react'
import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { useQueryClient } from '@tanstack/react-query'
import { composeProviders, Providers, type ProviderWrapper } from '@/components/providers'
import { useRpcConnectivity } from '@/lib/rpc-connectivity'

const OuterContext = createContext<string>('none')
const InnerContext = createContext<string>('none')

describe('composeProviders (#778)', () => {
  it('composes wrappers strictly outer-to-inner so inner providers can read outer context', () => {
    function InnerProvider({ children }: { children: React.ReactNode }) {
      const outer = useContext(OuterContext)
      return <InnerContext.Provider value={`inner(${outer})`}>{children}</InnerContext.Provider>
    }

    function Consumer() {
      const outer = useContext(OuterContext)
      const inner = useContext(InnerContext)
      return <div data-testid="result">{`${outer}|${inner}`}</div>
    }

    const wrappers: ProviderWrapper[] = [
      (children) => <OuterContext.Provider value="outer">{children}</OuterContext.Provider>,
      (children) => <InnerProvider>{children}</InnerProvider>,
    ]

    render(<>{composeProviders(wrappers, <Consumer />)}</>)
    expect(screen.getByTestId('result')).toHaveTextContent('outer|inner(outer)')
  })

  it('returns children unchanged when the wrapper list is empty', () => {
    render(<>{composeProviders([], <span data-testid="leaf">hello</span>)}</>)
    expect(screen.getByTestId('leaf')).toHaveTextContent('hello')
  })

  it('supports appending a new provider to the flat list without nesting JSX', () => {
    const ExtraContext = createContext<string>('missing')
    function Consumer() {
      return <span data-testid="extra">{useContext(ExtraContext)}</span>
    }

    const wrappers: ProviderWrapper[] = [
      (children) => <OuterContext.Provider value="base">{children}</OuterContext.Provider>,
    ]
    wrappers.push((children) => (
      <ExtraContext.Provider value="appended">{children}</ExtraContext.Provider>
    ))

    render(<>{composeProviders(wrappers, <Consumer />)}</>)
    expect(screen.getByTestId('extra')).toHaveTextContent('appended')
  })
})

describe('Providers runtime composition (#778)', () => {
  it('provides QueryClient and RpcConnectivity contexts to children', () => {
    function Probe() {
      const queryClient = useQueryClient()
      const rpc = useRpcConnectivity()
      return (
        <div data-testid="probe">
          {queryClient ? 'qc-ok' : 'qc-missing'}:
          {typeof rpc.reportRpcError === 'function' ? 'rpc-ok' : 'rpc-missing'}
        </div>
      )
    }

    render(
      <Providers>
        <Probe />
      </Providers>
    )

    expect(screen.getByTestId('probe')).toHaveTextContent('qc-ok:rpc-ok')
  })
})
