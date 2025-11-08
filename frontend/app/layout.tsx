import "./globals.css";
import "@rainbow-me/rainbowkit/styles.css";
import { ReactNode } from "react";
import { Providers } from "./providers";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { FhevmStatus } from "@/components/FhevmStatus";

export const metadata = {
  title: "ChainTrace • Blockchain Supply Monitor",
  description: "Enterprise-grade supply chain tracking powered by FHEVM encryption",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="zh-CN">
      <head>
        <link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>⛓️</text></svg>" />
      </head>
      <body>
        <Providers>
          <div className="min-h-screen flex flex-col">
            {/* Top Bar - 扁平设计 */}
            <nav className="sticky top-0 z-50 bg-slate-950/95 backdrop-blur-sm border-b border-cyan-500/30">
              <div className="max-w-full px-6 py-3">
                <div className="flex items-center justify-between">
                  {/* Logo - 极简风格 */}
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-cyan-500 flex items-center justify-center text-lg">
                      ⛓️
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xl font-bold text-cyan-400 uppercase tracking-wider">ChainTrace</span>
                      <span className="text-xs text-slate-500 font-mono">v2.0</span>
                    </div>
                  </div>
                  
                  {/* Right Side */}
                  <div className="flex items-center gap-4">
                    <FhevmStatus />
                    <ConnectButton 
                      chainStatus="icon"
                      accountStatus={{
                        smallScreen: "avatar",
                        largeScreen: "full"
                      }}
                      showBalance={{
                        smallScreen: false,
                        largeScreen: true
                      }}
                    />
                  </div>
                </div>
              </div>
            </nav>

            {/* Main Content - 全宽布局 */}
            <main className="flex-1 px-6 py-8">
              {children}
            </main>

            {/* Footer - 极简 */}
            <footer className="py-4 border-t border-slate-800 text-center">
              <div className="text-xs text-slate-600 font-mono uppercase tracking-widest">
                FHEVM POWERED • CHAINTRACE {new Date().getFullYear()}
              </div>
            </footer>
          </div>
        </Providers>
      </body>
    </html>
  );
}
