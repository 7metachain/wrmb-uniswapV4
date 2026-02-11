import { getDefaultConfig } from '@rainbow-me/rainbowkit';
import { sepolia } from 'wagmi/chains';

export const config = getDefaultConfig({
  appName: 'Cina Dapp',
  projectId: 'YOUR_PROJECT_ID', // TODO: User needs to provide this or use public one for dev
  chains: [sepolia],
  ssr: false, // If using Next.js, set to true
});
