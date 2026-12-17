import { PortfolioNav } from "@/components/portfolio-nav";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return <PortfolioNav>{children}</PortfolioNav>;
}
