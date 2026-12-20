
import Sidebar from "./Sidebar";
import Navbar from "./Navbar";

const DashboardLayout = ({ children }) => {
  return (
    <div className="flex h-screen overflow-hidden bg-slate-100">

      {/* Fixed Sidebar */}
      <Sidebar />

      {/* Main Application Area */}
      <div className="flex min-w-0 flex-1 flex-col h-screen">

        {/* Fixed Navbar */}
        <div className="sticky top-0 z-40 shrink-0">
          <Navbar />
        </div>

        {/* Scrollable Page Content */}
        <main className="min-h-0 flex-1 overflow-y-auto p-8">
          {children}
        </main>

      </div>
    </div>
  );
};

export default DashboardLayout;
