
import DashboardLayout from "../components/layout/DashboardLayout";

const Team = () => {
  return (
    <DashboardLayout>
      <div>
        <h1 className="text-2xl font-bold text-slate-800">
          Team
        </h1>
        <p className="mt-2 text-slate-500">
          View and manage your team members here.
        </p>
      </div>
    </DashboardLayout>
  );
};

export default Team;
