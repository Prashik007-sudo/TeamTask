
import DashboardLayout from "../components/layout/DashboardLayout";

const Tasks = () => {
  return (
    <DashboardLayout>
      <div>
        <h1 className="text-2xl font-bold text-slate-800">
          My Tasks
        </h1>
        <p className="mt-2 text-slate-500">
          View and manage your assigned tasks here.
        </p>
      </div>
    </DashboardLayout>
  );
};

export default Tasks;
