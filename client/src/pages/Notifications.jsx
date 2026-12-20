
import DashboardLayout from "../components/layout/DashboardLayout";

const Notifications = () => {
  return (
    <DashboardLayout>
      <div>
        <h1 className="text-2xl font-bold text-slate-800">
          Notifications
        </h1>
        <p className="mt-2 text-slate-500">
          Stay updated with your project activities here.
        </p>
      </div>
    </DashboardLayout>
  );
};

export default Notifications;
