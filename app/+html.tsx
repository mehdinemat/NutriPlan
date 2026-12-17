import { ScrollViewStyleReset } from 'expo-router/html'
import type { ReactNode } from 'react'

export default function Html({ children }: { children: ReactNode }) {
  return (
    <html lang="fa">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="#f5f6ef" />
        <title>NutriPlan | برنامهٔ تغذیه</title>
        <ScrollViewStyleReset />
        <style>{'body{background:#f5f6ef} :focus-visible{outline:2px solid #40694d;outline-offset:3px}'}</style>
      </head>
      <body>{children}</body>
    </html>
  )
}
