export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: '#0b1f43',
        midnight: '#0b1f43',
        blue: '#2764d8',
        soft: '#eef3fa',
        teal: '#1f7a6b',
        gold: '#c25a2b',
        clay: '#c25a2b',
        cream: '#f7f3ee',
        off: '#f8f8f7',
        ink: '#1e293b',
        mute: '#64748b',
        line: '#e4ecfa'
      },
      fontFamily: {
        head: ['Manrope', 'Plus Jakarta Sans', 'sans-serif'],
        sans: ['DM Sans', 'Inter', 'sans-serif']
      },
      boxShadow: {
        soft: '0 12px 34px rgba(22, 33, 62, 0.08)',
        lift: '0 22px 55px rgba(22, 33, 62, 0.13)'
      }
    }
  },
  plugins: []
}
