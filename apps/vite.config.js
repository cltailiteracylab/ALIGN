import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// The supplied ALIGN credentials use the NEXT_PUBLIC_ prefix.
// Expose that prefix to this Vite frontend without changing the credential names.
export default defineConfig({
  plugins: [react()],
  envPrefix: ['VITE_', 'NEXT_PUBLIC_'],
})
