import DottedBackground from "@/components/background/DottedBackground";
import DesktopContainer from "@/components/desktop/DesktopContainer";
import { WindowManagerProvider } from "@/context/WindowManagerContext";
import { ThemeProvider } from "@/context/ThemeContext";

export default function Home() {
  return (
    <ThemeProvider>
      <WindowManagerProvider>
        <main className="relative w-screen h-screen h-[100dvh] overflow-hidden">
          {/* Step 1: Responsive Dotted Background */}
          <DottedBackground />

          {/* Step 2, 3 & 4: Interactive Desktop, Dock & Top Menu Bar */}
          <DesktopContainer />
        </main>
      </WindowManagerProvider>
    </ThemeProvider>
  );
}
