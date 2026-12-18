import ArenaShell from "@/arena/ArenaShell";

export default function ArenaLayout({ children }: { children: React.ReactNode }) {
  return <ArenaShell>{children}</ArenaShell>;
}
