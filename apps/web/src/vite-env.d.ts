/// <reference types="vite/client" />
interface ImportMetaEnv {
  /** Só quando a API mora em outro endereço, como `https://meu-projeto.onrender.com`. */
  readonly VITE_API_URL?: string;
}
