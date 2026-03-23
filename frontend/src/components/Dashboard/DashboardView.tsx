import { useAuth } from '../../context/AuthContext';

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) return 'Good morning';
  if (hour >= 12 && hour < 18) return 'Good afternoon';
  return 'Good evening';
}

function getFormattedDate(): string {
  return new Date().toLocaleDateString('en-IE', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

function getFirstName(username: string): string {
  const parts = username.split(/[_.]/);
  const first = parts[0];
  return first.charAt(0).toUpperCase() + first.slice(1);
}

export function DashboardView() {
  const { user } = useAuth();

  const greeting = getGreeting();
  const firstName = user ? getFirstName(user.username) : '';
  const dateString = getFormattedDate();

  return (
    <div className="max-w-6xl mx-auto px-4 py-12">
      {/* Greeting header */}
      <div className="mb-8">
        <h1 className="text-4xl font-bold" style={{ color: '#255BE3' }}>
          {greeting}, {firstName}
        </h1>
        <p className="text-gray-500 mt-2 text-lg">{dateString}</p>
      </div>

      {/* TODO: summary stat cards */}
    </div>
  );
}