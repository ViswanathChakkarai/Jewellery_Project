/** @type {import('tailwindcss').Config} */
export default {
    content: [
      "./index.html",
      "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
      extend: {
        colors: {
            // Using a premium palette
            primary: '#1a1a1a', // Dark elegant
            accent: '#d4af37', // Gold
            secondary: '#f5f5f5', // Light gray
        }
      },
    },
    plugins: [],
  }
