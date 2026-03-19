'use client';

import { ReactNode } from 'react';
import { OnchainKitProvider } from '@coinbase/onchainkit';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { WagmiProvider, createConfig, http } from 'wagmi';
import { base, baseSepolia } from 'wagmi/chains';
import { farcasterFrame } from '@farcaster/miniapp-wagmi-connector';

const baseMainnetRpc = process.env.NEXT_PUBLIC_BASE_RPC_URL || process.env.NEXT_PUBLIC_BASE_RPC || 'https://mainnet.base.org';
const baseSepoliaRpc = process.env.NEXT_PUBLIC_BASE_SEPOLIA_RPC_URL || process.env.NEXT_PUBLIC_BASE_SEPOLIA_RPC || 'https://sepolia.base.org';

const config = createConfig({
  chains: [base, baseSepolia],
  transports: {
    [base.id]: http(baseMainnetRpc),
    [baseSepolia.id]: http(baseSepoliaRpc),
  },
  connectors: [farcasterFrame()],
});

const queryClient = new QueryClient();

export function MiniAppProviders({ children }: { children: ReactNode }) {
  return (
    <WagmiProvider config={config}>
      <QueryClientProvider client={queryClient}>
        <OnchainKitProvider chain={base} apiKey={process.env.NEXT_PUBLIC_CDP_CLIENT_API_KEY}>
          {children}
        </OnchainKitProvider>
      </QueryClientProvider>
    </WagmiProvider>
  );
}
