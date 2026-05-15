import { useState, useEffect } from "react";
import { Frown } from "lucide-react";
import { DebtVisual } from "./components/DebtVisual";
import { TaskForm } from "./components/TaskForm";
import { ActivityLog, Activity } from "./components/ActivityLog";
import { projectId, publicAnonKey } from "/utils/supabase/info";

const API_URL = `https://${projectId}.supabase.co/functions/v1/make-server-2f49e942`;

export default function App() {
  const [debt, setDebt] = useState(-24000000); // 2.4 crore rupees
  const [activities, setActivities] = useState<Activity[]>([]);
  const [procrastinationAmount, setProcrastinationAmount] = useState("10000");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  // Load saved state on mount
  useEffect(() => {
    document.title = "Hazel's Tracker - Get The Trash Out";

    const loadState = async () => {
      try {
        // Try loading from Supabase first
        const response = await fetch(`${API_URL}/tracker/state`, {
          headers: {
            Authorization: `Bearer ${publicAnonKey}`,
          },
        });

        if (response.ok) {
          const data = await response.json();
          setDebt(data.debt);

          // Convert timestamp strings back to Date objects
          const activitiesWithDates = data.activities.map((activity: any) => ({
            ...activity,
            timestamp: new Date(activity.timestamp),
          }));
          setActivities(activitiesWithDates);
          console.log("Loaded state from Supabase");
        } else {
          throw new Error("Supabase not available");
        }
      } catch (error) {
        // Fallback to localStorage if Supabase isn't deployed yet
        console.log("Loading from localStorage (Supabase not deployed yet)");
        const savedState = localStorage.getItem("hazel_tracker_state");
        if (savedState) {
          try {
            const data = JSON.parse(savedState);
            setDebt(data.debt);
            const activitiesWithDates = data.activities.map((activity: any) => ({
              ...activity,
              timestamp: new Date(activity.timestamp),
            }));
            setActivities(activitiesWithDates);
          } catch (e) {
            console.error("Error parsing localStorage data:", e);
          }
        }
      } finally {
        setIsLoading(false);
      }
    };

    loadState();
  }, []);

  // Save state whenever debt or activities change
  useEffect(() => {
    if (isLoading) return; // Don't save during initial load

    const saveState = async () => {
      setIsSaving(true);
      try {
        // Try saving to Supabase
        const response = await fetch(`${API_URL}/tracker/state`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${publicAnonKey}`,
          },
          body: JSON.stringify({
            debt,
            activities,
          }),
        });

        if (response.ok) {
          console.log("Saved to Supabase successfully");
        } else {
          throw new Error("Supabase not available");
        }
      } catch (error) {
        // Fallback to localStorage if Supabase isn't deployed yet
        console.log("Saving to localStorage (Supabase not deployed yet)");
        localStorage.setItem(
          "hazel_tracker_state",
          JSON.stringify({ debt, activities })
        );
      } finally {
        setIsSaving(false);
      }
    };

    saveState();
  }, [debt, activities, isLoading]);

  const handleAddTask = (taskName: string, amount: number) => {
    setDebt((prev) => prev + amount);
    setActivities((prev) => [
      {
        id: Date.now().toString(),
        type: "task",
        description: taskName,
        amount: amount,
        timestamp: new Date(),
      },
      ...prev,
    ]);
  };

  const handleProcrastinate = () => {
    const amount = parseFloat(procrastinationAmount) || 10;
    setDebt((prev) => prev - amount);
    setActivities((prev) => [
      {
        id: Date.now().toString(),
        type: "procrastination",
        description: "Procrastinated",
        amount: amount,
        timestamp: new Date(),
      },
      ...prev,
    ]);
  };

  const getDebtStatus = () => {
    if (debt < 0) return { text: "Debt", color: "text-red-600" };
    if (debt === 0) return { text: "Balanced", color: "text-gray-600" };
    return { text: "Surplus", color: "text-green-600" };
  };

  const status = getDebtStatus();

  if (isLoading) {
    return (
      <div className="size-full bg-gradient-to-br from-blue-50 to-purple-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-green-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading your tracker...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="size-full bg-gradient-to-br from-blue-50 to-purple-50 overflow-y-auto">
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        <header className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-800 mb-2">Hazel's Tracker</h1>
          <p className="text-gray-600">
            Complete tasks to reduce debt, or procrastinate and watch it grow!
          </p>
          <p className="text-sm text-gray-500 mt-1">getthetrashout.com</p>
          {isSaving && (
            <p className="text-xs text-green-600 mt-2">💾 Saving...</p>
          )}
        </header>

        <div className="grid lg:grid-cols-2 gap-8 mb-8">
          {/* Left column - Visual and Debt Display */}
          <div className="space-y-6">
            <div className="bg-white rounded-lg shadow-md p-6">
              <div className="text-center mb-6">
                <p className="text-sm text-gray-600 mb-2">{status.text}</p>
                <p className={`text-5xl font-bold ${status.color}`}>
                  ₹{debt.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                </p>
              </div>
              <DebtVisual debtAmount={debt} />
            </div>

            {/* Procrastination section */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h2 className="text-xl font-semibold text-gray-800 mb-4">
                Procrastinate
              </h2>
              <div className="space-y-4">
                <div className="space-y-2">
                  <label htmlFor="procrastination-amount" className="block text-sm text-gray-700">
                    Penalty Amount
                  </label>
                  <input
                    id="procrastination-amount"
                    type="number"
                    step="0.01"
                    value={procrastinationAmount}
                    onChange={(e) => setProcrastinationAmount(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                </div>
                <button
                  onClick={handleProcrastinate}
                  className="w-full bg-red-600 hover:bg-red-700 text-white py-3 rounded-lg flex items-center justify-center gap-2 transition-colors"
                >
                  <Frown size={20} />
                  I Procrastinated
                </button>
              </div>
            </div>
          </div>

          {/* Right column - Task form and Activity log */}
          <div className="space-y-6">
            <TaskForm onAddTask={handleAddTask} />
            <ActivityLog activities={activities} />
          </div>
        </div>
      </div>
    </div>
  );
}