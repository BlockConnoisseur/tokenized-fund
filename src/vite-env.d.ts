/// <reference types="vite/client" />

declare interface ImportMetaEnv {
  readonly VITE_HELIUS_API_KEY?: string;
  readonly VITE_MAINNET_RPC_URL?: string;
}

declare interface ImportMeta {
  readonly env: ImportMetaEnv;
}
