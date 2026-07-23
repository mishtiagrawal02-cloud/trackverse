import type { ReactNode } from "react";
import Sidebar from "./Sidebar";

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <div className="shell">
      <div className="orbs">
        <div className="orb o1" /><div className="orb o2" /><div className="orb o3" />
      </div>
      <Sidebar />
      <main className="main">{children}</main>
    </div>
  );
}
