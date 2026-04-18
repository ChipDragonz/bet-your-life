import { createConfig, http } from 'wagmi';
import { celo, celoSepolia } from 'wagmi/chains';
import { injected } from 'wagmi/connectors';

export const config = createConfig({
  chains: [celo, celoSepolia], // Hỗ trợ cả mạng thật và mạng thử nghiệm
  connectors: [
    injected({
      target: 'metaMask', // MiniPay giả lập môi trường giống MetaMask để dễ tích hợp
    }),
  ],
  transports: {
    [celo.id]: http(),
    [celoSepolia.id]: http(),
  },
});