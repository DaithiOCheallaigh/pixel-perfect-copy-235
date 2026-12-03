import { Outlet } from "react-router-dom";
import RouteBoundary from "@/components/RouteErrorBoundary";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";

const PortfolioLayout = () => (
  <div className="relative isolate bg-card">
    <Navigation visible />
    <div className="relative z-[2] -mb-8 overflow-clip rounded-b-[32px] bg-background">
      <RouteBoundary><Outlet /></RouteBoundary>
    </div>
    <Footer />
  </div>
);

export default PortfolioLayout;
